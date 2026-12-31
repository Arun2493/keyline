import { tokens } from '../../src/lib/cluster';
import { DRAWINGS } from '../../src/lib/scenes';
import { shorten, wordCount } from '../../src/lib/text';
import type { Scene, Show, Story } from '../../src/types';
import { copied, strangeNumbers, tidy } from './check';
import { Claude, inParallel, StopWriting } from './claude';
import { CONTEXT } from './prompts';
import { settings } from './settings';
import type { Brief, State } from './state';
import { chunks, wikimedia } from './wikimedia';

interface RawContext { hook: string | null; before: string | null; now: string | null; who: { name: string; text: string; art: Scene | Show }[]; background: string | null; ws?: Partial<Record<'who' | 'what' | 'when' | 'where' | 'how', string | null>>; whys?: { ask: string; text: string }[]; used: number[] }
/** True when most of the words that carry meaning are the same. */
const sameWords = (a: string, b: string) => { const x = tokens(a), y = new Set(tokens(b)); return x.length > 0 && x.filter((t) => y.has(t)).length >= x.length * 0.7; };

type Known = { title: string; text: string; url: string };
const known = (state: State, t: string): Known | undefined => { const i = state.intros[t]; return i && i.text ? (i as Known) : undefined; };

/** Gets the first lines of Wikipedia articles. Those that do not exist are remembered too, so we ask only once. */
export async function readIntros(titles: string[], state: State, at: number): Promise<void> {
  const need = [...new Set(titles)].filter((t) => t && !state.intros[t]);
  for (const part of chunks(need, 20)) {
    const j = await wikimedia(settings.wikipedia, { redirects: '1', prop: 'extracts|pageprops|info', ppprop: 'disambiguation', inprop: 'url', exintro: '1', explaintext: '1', exlimit: '20', titles: part.join('|') });
    const to = new Map<string, string>();
    for (const r of [...(j.query?.normalized ?? []), ...(j.query?.redirects ?? [])]) to.set(r.from, r.to);
    const follow = (t: string) => { let x = t; for (let i = 0; i < 4 && to.has(x); i++) x = to.get(x)!; return x; };
    const pages = new Map<string, any>((j.query?.pages ?? []).map((p: any) => [p.title, p]));
    for (const t of part) {
      const p = pages.get(follow(t));
      const words = String(p?.extract ?? '').replace(/\s+/g, ' ').replace(/\(\s*[;,]?\s*\)/g, '').trim();
      state.intros[t] = words.length > 80 && !p.pageprops?.disambiguation
        ? { title: p.title, text: shorten(words, 170), url: p.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`, at }
        : { text: '', at };
    }
  }
}

/** Adds the pages behind "Why it matters": the reason in one line, what changes, who feels it and how it began. */
export async function addContext(briefs: Brief[], claude: Claude, state: State, at: number, log: (s: string) => void, news: { id: string; outlet: string; title: string; summary: string }[] = []): Promise<void> {
  const reports = new Map(news.map((a) => [a.id, a]));
  const need = briefs.filter((b) => !b.story.background && !b.story.hook && (b.story as Story & { lookup?: string[] }).lookup !== undefined);
  if (!need.length) return;
  try {
    await readIntros(need.flatMap((b) => b.story.lookup ?? []), state, at);
  } catch (e) {
    log(`Background: ${(e as Error).message}. These stories get it next hour.`);
    return;
  }
  let done = 0;
  await inParallel(need, 5, async (b) => {
    const s = b.story;
    const pages = [...new Map((s.lookup ?? []).map((t) => known(state, t)).filter((x): x is Known => !!x).map((x) => [x.title, x])).values()];
    const own = [s.headline, s.summary, ...s.points, s.why, s.next ?? ''].join(' ');
    const told = b.articles.map((id) => reports.get(id)).filter((a) => !!a).slice(0, 6).map((a) => `${a!.outlet}: ${a!.title}. ${shorten(a!.summary, 90)}`);
    const all = [own, ...pages.map((p) => `${p.title}. ${p.text}`), ...told];
    const safe = (t: string) => t.replace(/</g, '‹').replace(/>/g, '›');
    try {
      const { data } = await claude.ask<RawContext>(CONTEXT, [{
        role: 'user',
        content: [`<story place="${safe(s.place)}">\n${safe(own)}\n</story>`, ...told.map((t) => `<report>\n${safe(t)}\n</report>`), ...pages.map((p, n) => `<article n="${n + 1}" title="${safe(p.title)}">\n${safe(p.text)}\n</article>`)].join('\n'),
      }]);
      const fine = (t: string, least: number, most: number) => {
        const n = wordCount(t);
        return n >= least && n <= most && !strangeNumbers(t, all.join('\n'), [at]).length && !copied(t, all.slice(1)) ? t : undefined;
      };
      const text = (t: string | null, least: number, most: number) => fine(tidy(t), least, most);
      const line = (t: string | null, least: number, most: number) => text(t, least, most)?.replace(/^./, (x) => x.toUpperCase());
      const background = text(data.background, 12, 78), hook = line(data.hook, 3, 12);
      const before = line(data.before, 2, 16), now = line(data.now, 2, 16);
      const who = (data.who ?? []).flatMap((x) => {
        const name = tidy(x.name).replace(/\.$/, ''), says = line(x.text, 2, 16);
        return says && name && wordCount(name) <= 4 && !strangeNumbers(name, all.join('\n'), [at]).length ? [{ name, text: /[.?]$/.test(says) ? says : `${says}.`, ...(DRAWINGS[x.art as Scene] || /^(film|series|music|games|stage)$/.test(x.art) ? { art: x.art } : {}) }] : [];
      }).slice(0, 3);
      if (background) {
        s.background = background;
        const used = data.used.map((n) => pages[n - 1]).filter(Boolean);
        if (used.length) s.more = used.slice(0, 3).map(({ title, url }) => ({ title, url }));
      }
      // A hook that only says the headline again is no reason to read on.
      if (hook && !sameWords(hook, s.headline)) s.hook = hook.replace(/([^.?])\.$/, (m, x) => (/[.?] /.test(hook) ? m : x));
      // One half of the change says nothing without the other.
      if (before && now) s.shift = { before, now };
      if (who.length > 1) s.who = who;
      const stop = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`), row = (t: string | null | undefined) => { const x = line(t ?? null, 1, 22); return x ? { text: x } : undefined; };
      const ws = { who: row(data.ws?.who), what: row(data.ws?.what), when: row(data.ws?.when), where: row(data.ws?.where), how: row(data.ws?.how) };
      // A step without a sound answer ends the ladder, because the next one would hang in the air.
      const whys: { ask: string; text: string }[] = [];
      for (const x of (data.whys ?? []).slice(0, 5)) { const ask = line(x.ask, 2, 14), text = line(x.text, 4, 30); if (!ask || !text) break; whys.push({ ask: /\?$/.test(ask) ? ask : `${ask.replace(/[.!]$/, '')}?`, text: stop(text) }); }
      if (Object.values(ws).filter(Boolean).length > 2) s.ws = { ...ws, ...(whys.length ? { why: { text: whys[0].text } } : {}) };
      if (whys.length) s.whys = whys;
      // One try is enough. A story without background still makes sense.
      delete s.lookup;
      if (background || s.hook || s.who || s.whys) done++;
    } catch (e) {
      if (!(e instanceof StopWriting)) log(`Background: ${(e as Error).message}`);
    }
  });
  log(`Explained ${done} of ${need.length} new stories`);
}
