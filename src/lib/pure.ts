import type { Aid, DayRecap, Edition, Opinion, Story, WeekRecap } from '../types';
import { speaks, stamp, tongue } from './lang';
import { sentences } from './text';

/**
 * In another language the app shows and reads aloud only what is there in that language. An article without a translation is left out,
 * and so is every sentence on its other pages that has none. So no page and no voice mixes two languages.
 */
const memo = new WeakMap<object, { by: string; out: unknown }>();
function once<T extends object, R>(x: T, make: (x: T) => R): R {
  const by = `${stamp()} ${held}`, had = memo.get(x);
  if (had?.by === by) return had.out as R;
  const out = make(x);
  memo.set(x, { by, out });
  return out;
}
/** Somebody sent the reader a link to this story. It opens in any case. */
let held = '';
export const hold = (id: string) => { held = id; };
/** It opens also when the reader takes a break from such news. */
export const isHeld = (id: string) => !!id && id === held;

const ok = <T extends { text: string }>(x: T | undefined): T | undefined => (x && speaks(x.text) ? x : undefined);
const some = <T>(list: T[] | undefined, fits: (x: T) => boolean): T[] | undefined => { const l = list?.filter(fits); return l?.length ? l : undefined; };
/** The sentences before the first one that has no translation. What follows it may lean on it. */
export function upTo(text: string): string {
  if (!text || speaks(text)) return text;
  const l = sentences(text), n = l.findIndex((x) => !speaks(x));
  return l.slice(0, Math.max(0, n)).join(' ');
}
const known = (k: Story['known']): Story['known'] => {
  if (!k) return undefined;
  const why = ok(k.why), context = some(k.context, (x) => speaks(x.text)), facts = some(k.facts, (x) => speaks(x.text));
  return why || context || facts ? { ...(why ? { why } : {}), ...(context ? { context } : {}), ...(facts ? { facts } : {}) } : undefined;
};
const aid = (a?: Aid): Aid | undefined => (a && speaks(a.title) && a.items.every((x) => speaks('text' in x ? x.text : x.label)) ? a : undefined);
/** "BBC News: The mayor said ..." names the paper in front. */
const point = (p: string) => speaks(p.split(': ').slice(1).join(': ') || p);

/** The story with only what is there in the language of the reader, or undefined when its headline or its first sentence is not. */
export function pureStory(s: Story): Story | undefined {
  if (tongue() === 'en' || s.id === held) return s;
  return once(s, () => {
    const summary = upTo(s.summary);
    if (!speaks(s.headline) || (s.summary && !summary)) return undefined;
    const ws = s.ws && ok(s.ws.what) ? { ...s.ws, who: ok(s.ws.who), where: ok(s.ws.where), why: ok(s.ws.why), how: ok(s.ws.how) } : undefined;
    const stop = s.whys?.findIndex((w) => !speaks(w.text)) ?? -1, whys = stop < 0 ? s.whys : stop > 1 ? s.whys!.slice(0, stop) : undefined;
    return {
      ...s, summary, ws, whys, picture: s.picture && !speaks(s.picture.caption) ? { ...s.picture, caption: undefined } : s.picture, known: known(s.known), points: s.points.filter(point), why: speaks(s.why) ? s.why : '',
      background: speaks(s.background) ? s.background : undefined, hook: speaks(s.hook) ? s.hook : undefined, next: speaks(s.next) ? s.next : undefined,
      trail: ((l) => (l && l.length > 1 ? l : undefined))(some(s.trail, (x) => speaks(x.text))),
      shift: s.shift && speaks(s.shift.before) && speaks(s.shift.now) ? s.shift : undefined, who: some(s.who, (w) => speaks(w.text)), posts: some(s.posts, (p) => speaks(p.text)),
      number: s.number && speaks(s.number.label) ? s.number : undefined, aid: aid(s.aid), words: s.words.filter((w) => speaks(w.meaning)),
    };
  });
}
export const pureList = (list: Story[]): Story[] => (tongue() === 'en' ? list : once(list, () => list.flatMap((s) => pureStory(s) ?? [])));

function pureView(o: Opinion): Opinion | undefined {
  const summary = upTo(o.summary);
  if (!speaks(o.headline) || (o.summary && !summary)) return undefined;
  return {
    ...o, summary, points: o.points.filter((p) => speaks(p)), words: o.words.filter((w) => speaks(w.meaning)), ...(speaks(o.takeaway) && o.takeaway ? {} : { takeaway: sentences(summary)[0] ?? o.headline, quoted: undefined }), means: ok(o.means), known: known(o.known),
    reads: some(o.reads, (r) => speaks(r.title) && speaks(r.text)), other: ok(o.other),
  };
}
/** A line that leads to a story only stands there when the story does. */
function pureDay(d: DayRecap | undefined, there: (id?: string) => boolean): DayRecap | undefined {
  if (!d) return undefined;
  const lines = d.lines.filter((l) => speaks(l.text) && there(l.storyId)), lead = upTo(d.lead) || lines[0]?.text;
  return lead ? { ...d, lead, lines, numbers: d.numbers.filter((n) => speaks(n.label) && there(n.storyId)) } : undefined;
}
function pureWeek(w: WeekRecap | undefined): WeekRecap | undefined {
  if (!w) return undefined;
  const threads = w.threads.flatMap((t) => { const steps = t.steps.filter((x) => speaks(x.text)); return speaks(t.title) && steps.length > 1 ? [{ ...t, steps, next: speaks(t.next) ? t.next : undefined }] : []; });
  const more = w.more.filter((m) => speaks(m.text)), lead = upTo(w.lead) || more[0]?.text;
  return lead && threads.length ? { ...w, lead, threads, more, numbers: w.numbers.filter((n) => speaks(n.label)), quiz: some(w.quiz, (q) => speaks(q.q) && q.options.every((x) => speaks(x))) } : undefined;
}

/** The edition that the reader sees. In English it is the edition itself, and also when nobody has translated this one. */
export function pureEdition(e: Edition): Edition {
  const code = tongue();
  if (code === 'en' || !e.tongues?.includes(code)) return e;
  return once(e, () => {
    const stories = pureList(e.stories), lands = e.lands && pureList(e.lands), ids = new Set([...stories, ...(lands ?? [])].map((s) => s.id)), had = new Set([...e.stories, ...(e.lands ?? [])].map((s) => s.id));
    const there = (id?: string) => !id || ids.has(id) || !had.has(id), rounds = e.game?.rounds.filter((r) => speaks(r.text) && speaks(r.headline));
    return {
      ...e, stories, ...(lands ? { lands } : {}), ...(e.good ? { good: pureList(e.good) } : {}), opinions: e.opinions.flatMap((o) => pureView(o) ?? []), day: pureDay(e.day, there), week: pureWeek(e.week),
      facts: some(e.facts, (f) => speaks(f.claim) && speaks(f.truth)), coming: some(e.coming, (c) => speaks(c.text) && speaks(c.when)), big: some(e.big, (b) => speaks(b.headline) && speaks(b.text)),
      game: e.game && rounds && rounds.length > 2 ? { ...e.game, rounds } : undefined,
      quiz: ((l) => (l && l.length > 2 ? l : undefined))(some(e.quiz, (q) => speaks(q.q) && speaks(q.why) && q.options.every((x) => speaks(x)))),
      // The word of the day is an English word, so it only stands in the English edition.
      daily: e.daily?.map((d) => ({ ...d, word: undefined, then: d.then.filter((t) => speaks(t.text)), fact: ok(d.fact) })),
    };
  });
}
