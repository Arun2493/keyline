import { plain } from '../../src/lib/text';
import type { Daily } from '../../src/types';
import { settings } from './settings';
import type { State } from './state';
import { wikimedia } from './wikimedia';

/**
 * Something good to know every day: a word with its meaning, what happened on this day, and a fact that surprises.
 * The words come from Wiktionary and the rest from Wikipedia, which everybody may use who names them.
 */
const WORDS = 'https://en.wiktionary.org/w/api.php', DAY = 864e5;
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const KIND: Record<string, string> = { adj: 'adjective', adv: 'adverb', n: 'noun', v: 'verb', 'proper n': 'name', 'proper noun': 'name', phrase: 'phrase', interj: 'interjection', idiom: 'idiom', prep: 'preposition', proverb: 'proverb' };
/** A page for everybody, also for children. Blood and bedrooms stay out. */
const GRIM = /\b(sex\w*|porn\w*|rap(?:e|ed|ist)|incest|naked|nude|genital\w*|penis|vagina\w*|prostitut\w*|abus\w*|suicid\w*|murder\w*|massacre\w*|genocid\w*|execut(?:ed|ion)|tortur\w*|behead\w*|lynch\w*|slaughter\w*|corpses?|vulgar|offensive|derogatory|slur|obscene|kill(?:s|ed|ing)|assassinat\w*|terrorist|holocaust|nazi\w*|bomb(?:ed|ing|ings)?|stabb\w*|shot dead|died|dead|deaths?)\b/i;
const items = (html: string) => [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
const page = async (base: string, name: string) => String((await wikimedia(base, { action: 'parse', page: name, prop: 'text', redirects: '1', disablelimitreport: '1', disableeditsection: '1' }))?.parse?.text ?? '');
const calm = (html: string) => plain(html.replace(/<(style|script|sup)\b[\s\S]*?<\/\1>/g, '').replace(/<i>\s*\((?:[^()<]* )?(?:pictured|depicted|shown|logo|poster|audio featured|video featured)[^)]*\)\s*<\/i>/gi, '')).replace(/\s*\((?:[^()]* )?(?:pictured|depicted|shown)(?: [^()]*)?\)/gi, '').replace(/\s+([,.;:?!’])/g, '$1').trim();
/** The article that an entry is about stands in bold. */
const about = (html: string, base: string) => { const a = (/<b>\s*(?:<i>\s*)?<a href="(\/wiki\/[^"#]+)/.exec(html) ?? /<a href="(\/wiki\/(?!\d{1,4}")[^"#:]+)"/.exec(html))?.[1]; return a ? `${base}${a.replace(/&amp;/g, '&')}` : undefined; };

/** The word of the day, as Wiktionary's own page shows it. */
export function wordIn(html: string): Daily['word'] {
  const title = calm(/id="WOTD-rss-title"[^>]*>([\s\S]*?)<\/span>/.exec(html)?.[1] ?? ''), body = html.split('id="WOTD-rss-description"')[1] ?? '';
  // Only the first meaning. Smaller ones can hang below it in a list of their own.
  const first = calm((body.split(/<li\b[^>]*>/)[1] ?? '').split(/<(?:ol|ul|dl|li|\/li)\b/)[0]);
  // "(obsolete, medicine) The act of …": the remark in front says who uses the word.
  const meaning = first.replace(/^(?:\([^()]{2,60}\)\s*)+/, '').trim(), kind = calm(/<\/b>\s*<i>([^<]{1,24})<\/i>/.exec(html.split('id="WOTD-rss-title"')[1] ?? '')?.[1] ?? '').replace(/\.$/, '').toLowerCase();
  if (!title || title.length > 48 || meaning.length < 8 || meaning.length > 320 || GRIM.test(`${title} ${first}`)) return undefined;
  return { term: title, kind: KIND[kind] ?? (/^[a-z ]{3,14}$/.test(kind) ? kind : ''), meaning: /[.!?]$/.test(meaning) ? meaning : `${meaning}.`, url: `https://en.wiktionary.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}#English` };
}
/** "1879 – Thomas Edison showed …" */
export function daysIn(html: string): Daily['then'] {
  const list = items(html).flatMap((x) => {
    const text = calm(x), m = /^(\d{3,4})\s*[–—-]\s*(.{30,260}[.!?”"])$/.exec(text), url = about(x, 'https://en.wikipedia.org');
    return m && url ? [{ year: +m[1], text: m[2], url, grim: GRIM.test(m[2]) }] : [];
  });
  // Three of them, from the oldest to the newest. A glad day comes before a sad one.
  return [...list].sort((a, b) => Number(a.grim) - Number(b.grim)).slice(0, 3).sort((a, b) => a.year - b.year).map(({ grim, ...x }) => x);
}
/** "... that the tower was once a bridge?" becomes "The tower was once a bridge." */
export function factsIn(html: string): NonNullable<Daily['fact']>[] {
  return items(html).flatMap((x) => {
    const m = /^(?:\.\.\.|…)\s*that\s+(.{30,240})\?$/.exec(calm(x)), url = about(x, 'https://en.wikipedia.org');
    return m && url && !GRIM.test(m[1]) ? [{ text: `${m[1][0].toUpperCase()}${m[1].slice(1)}.`, url }] : [];
  });
}

/** Three days, because it is already tomorrow in Tokyo and still yesterday in Honolulu. Every phone shows the one of its own date. */
export async function dailyFor(state: State, at: number, log: (s: string) => void): Promise<Daily[] | undefined> {
  if (!settings.daily) return undefined;
  const kept = (state.daily ??= {}), keyOf = (t: number) => new Date(t).toISOString().slice(0, 10), days = [at - DAY, at, at + DAY].map(keyOf), part = async <T>(what: string, get: () => Promise<T>): Promise<T | undefined> => { try { return await get(); } catch (e) { log(`${what}: ${(e as Error).message}`); return undefined; } };
  for (const day of days) {
    const had = kept[day], [y, m, d] = day.split('-').map(Number), name = `${MONTH[m - 1]} ${d}`;
    if (had?.word && had.then.length) continue;
    const word = had?.word ?? await part('Word of the day', async () => wordIn(await page(WORDS, `Wiktionary:Word of the day/${y}/${name}`)));
    const then = had?.then.length ? had.then : (await part('This day in history', async () => daysIn(await page(settings.wikipedia, `Wikipedia:On this day/${name}`)))) ?? [];
    if (word || then.length) kept[day] = { day, then, ...(word ? { word } : {}), ...(had?.fact ? { fact: had.fact } : {}) };
  }
  // The facts change once a day, so each day gets one that no other day has.
  if (days.some((day) => kept[day] && !kept[day].fact)) {
    const used = new Set(Object.values(kept).map((x) => x.fact?.url)), facts = ((await part('Did you know', async () => factsIn(await page(settings.wikipedia, 'Template:Did you know')))) ?? []).filter((f) => !used.has(f.url));
    for (const day of days) if (kept[day] && !kept[day].fact && facts.length) kept[day].fact = facts.shift();
  }
  for (const day of Object.keys(kept)) if (!days.includes(day)) delete kept[day];
  const out = days.flatMap((day) => kept[day] ?? []);
  log(`Good to know: ${out.map((x) => `${x.day} ${x.word?.term ?? 'no word'}, ${x.then.map((t) => t.year).join(' ') || 'no history'}${x.fact ? ', a fact' : ''}`).join(' | ') || 'nothing'}`);
  if (settings.show) for (const x of out) log(`Daily | ${JSON.stringify(x)}`);
  return out.length ? out : undefined;
}
