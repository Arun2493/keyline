import Anthropic from '@anthropic-ai/sdk';
import { priceOf, settings } from './settings';
import { State, utcDay } from './state';

/** Thrown when writing has to stop: no key, a refused key, no credit, or today's budget is used up. */
export class StopWriting extends Error {}

type Turn = { role: 'user' | 'assistant'; content: string | (Anthropic.TextBlockParam | Anthropic.ImageBlockParam)[] };
export interface Job { system: string; schema: object; effort?: 'low' | 'medium' | 'high'; maxTokens?: number }

export class Claude {
  readonly client: Anthropic | null;
  calls = 0;
  read = 0;
  wrote = 0;
  private stopped?: string;
  /** Money that the work going on now has to leave for what comes after it. */
  private spare = 0;
  /** How much of today's budget may be used up by the end of this run. */
  private readonly limit: number;

  constructor(private state: State, private at: number) {
    // The key comes from ANTHROPIC_API_KEY.
    this.client = settings.hasWriter ? new Anthropic({ maxRetries: 6, timeout: 120000 }) : null;
    const day = utcDay(at);
    if (state.spent.day !== day) state.spent = { day, usd: 0 };
    // One busy hour must not eat the whole day. The very first run may, because there is nothing to show yet.
    const left = Math.max(0, settings.dailyUsd - state.spent.usd), hours = 24 - new Date(at).getUTCHours();
    this.limit = Object.keys(state.briefs).length < 15 ? settings.dailyUsd : state.spent.usd + Math.min(left, (left / hours) * 4);
  }
  get usd() {
    const [r, w] = priceOf(settings.model);
    return (this.read * r + this.wrote * w) / 1e6;
  }
  get reasonStopped() { return this.stopped; }
  /** Leaves this share of what is left for later. With 0 everything may be used. */
  leave(share: number) { this.spare = Math.max(0, this.limit - this.state.spent.usd) * share; }

  /** Sends one job and returns the answer as data in the agreed shape. */
  async ask<T>(job: Job, turns: Turn[]): Promise<{ data: T; text: string }> {
    if (!this.client) throw new StopWriting('No API key');
    if (this.stopped) throw new StopWriting(this.stopped);
    if (this.spare && this.state.spent.usd >= this.limit - this.spare) throw new StopWriting('The rest is for later');
    if (this.state.spent.usd >= this.limit) {
      this.stopped = this.limit >= settings.dailyUsd - 1e-9 ? `Today's budget of $${settings.dailyUsd} is used up` : `This hour's share of the budget is used up`;
      throw new StopWriting(this.stopped);
    }
    let res: Anthropic.Message;
    try {
      res = await this.client.messages.create({
        model: settings.model,
        max_tokens: job.maxTokens ?? 6000,
        system: job.system,
        messages: turns,
        output_config: { effort: job.effort ?? 'medium', format: { type: 'json_schema', schema: job.schema as Record<string, unknown> } },
      });
    } catch (e) {
      const status = e instanceof Anthropic.APIError ? e.status : undefined;
      // A wrong key, no credit or an unknown model will not fix itself in this run.
      if (status === 401 || status === 403 || status === 404 || /credit balance|billing/i.test((e as Error).message)) {
        this.stopped = `Claude API: ${(e as Error).message.slice(0, 160)}`;
        throw new StopWriting(this.stopped);
      }
      throw e;
    }
    const [r, w] = priceOf(settings.model);
    this.calls++;
    this.read += res.usage.input_tokens;
    this.wrote += res.usage.output_tokens;
    this.state.spent.usd += (res.usage.input_tokens * r + res.usage.output_tokens * w) / 1e6;
    if (res.stop_reason !== 'end_turn') throw new Error(`Claude stopped early: ${res.stop_reason}`);
    const text = res.content.filter((b): b is Anthropic.TextBlock => b.type === 'text').at(-1)?.text ?? '';
    return { data: JSON.parse(text) as T, text };
  }
}

/** Runs `work` on every item, a few at a time. */
export async function inParallel<T>(items: T[], atOnce: number, work: (x: T, i: number) => Promise<void>): Promise<void> {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(atOnce, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await work(items[i], i);
    }
  }));
}
