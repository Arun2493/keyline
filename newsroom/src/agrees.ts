import { ChildProcess, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { settings } from './settings';

/** Asks a small model whether a news text says what a sentence says. It stays open, because loading it takes longer than an answer. */
export interface Checker { ask(news: string, said: string[]): Promise<number[]>; stop(): void }
export async function openChecker(log: (s: string) => void): Promise<Checker | undefined> {
  if (!existsSync(join(settings.agree, 'model.onnx')) || !existsSync(join(settings.agree, 'tokenizer.json'))) return undefined;
  let p: ChildProcess | undefined, said = '';
  try {
    p = spawn('python3', ['newsroom/meaning/agrees.py', settings.agree], { stdio: ['pipe', 'pipe', 'pipe'] });
    const own = p, waits: { ok: (l: string) => void; no: (e: Error) => void }[] = [];
    let over = false;
    const end = (why: string) => { over = true; for (const w of waits.splice(0)) w.no(new Error(why)); };
    own.stderr!.on('data', (x) => { said = (said + x).slice(-600); });
    own.stdin!.on('error', () => end('it stopped'));
    own.on('error', (e) => end(e.message));
    own.on('close', (code) => end(said.trim().split('\n').pop() || `ended with ${code}`));
    createInterface({ input: own.stdout! }).on('line', (l) => waits.shift()?.ok(l));
    const next = (ms: number) => new Promise<string>((ok, no) => {
      if (over) return no(new Error('it stopped'));
      const t = setTimeout(() => { no(new Error('no answer')); own.kill('SIGKILL'); }, ms);
      waits.push({ ok: (l) => { clearTimeout(t); ok(l); }, no: (e) => { clearTimeout(t); no(e); } });
    });
    await next(120000);
    return {
      ask: async (news, list) => {
        if (!list.length) return [];
        const a = next(120000);
        own.stdin!.write(`${JSON.stringify(list.map((s) => [news, s]))}\n`);
        const out = JSON.parse(await a) as number[];
        if (out.length !== list.length || !out.every((x) => x >= 0 && x <= 1)) throw new Error('the checker gave a strange answer');
        return out;
      },
      stop: () => { own.stdin!.end(); own.kill(); },
    };
  } catch (e) {
    p?.kill('SIGKILL');
    log(`The checker of our own words does not start: ${(e as Error).message}`);
    return undefined;
  }
}
