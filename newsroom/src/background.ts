import { tokens } from '../../src/lib/cluster';
import { sentences, wordCount } from '../../src/lib/text';
import type { Said, Story } from '../../src/types';
import { settings } from './settings';
import type { State } from './state';
import { wikimedia } from './wikimedia';

export interface Page { title: string; index?: number; extract?: string; fullurl?: string; pageprops?: { disambiguation?: string } }

/** Calendars and lists explain nothing, and a film with the same name is about something else. */
const DULL = /^(\d{4} in\b|lists? of\b|timeline of\b|index of\b|outline of\b|deaths in\b|(january|february|march|april|may|june|july|august|september|october|november|december) \d|criticism of\b)|\b(controversies|in popular culture|filmography|discography|awards and nominations|named in)\b|\((film|\d{4} film|album|song|tv series|novel|video game|band|given name|surname)\)/i;
/** An article about an event tells what came before. One about a place or a person tells less. */
const EVENT = /\b(19|20)\d\d\b|\b(war|conflict|crisis|epidemic|outbreak|pandemic|election|trial|attacks?|strikes?|blockade|invasion|protests?|dispute|accord|treaty|negotiations|season|cup)\b/i;

/** The season of 2016 says nothing about the season of today, unless the story speaks of it. */
const longAgo = (title: string, words: string, year: number) => (title.match(/\b(1[89]|20)\d\d\b/g) ?? []).some((y) => +y < year - 1 && !words.includes(y)) && !/\bpresent\b/i.test(title);

/** The first lines without names in other scripts and without how to say them. */
export function firstLines(extract: string): string {
  let s = extract.replace(/\s+/g, ' ').trim();
  for (let before = ''; before !== s; ) { before = s; s = s.replace(/\s*\(([^()]*)\)/g, (all, x: string) => (/[^\u0000-\u024f\u2010-\u2026]|pronounc|listen|\bborn\b|:|;|lit\.|^\s*[,;]?\s*$/i.test(x) ? '' : all.replace('(', '\u0001').replace(')', '\u0002'))); }
  s = s.replace(/\u0001/g, '(').replace(/\u0002/g, ')').replace(/\s+([,.;])/g, '$1');
  const [one = '', two = ''] = sentences(s);
  const both = `${one} ${two}`.trim();
  return wordCount(one) < 32 && two && wordCount(both) <= 56 ? both : one;
}

/** What to look for: the words that most outlets use in their headlines, names first. */
export function searchFor(s: Story, most: number): string {
  const n = new Map<string, { word: string; count: number; name: number; first: number }>();
  const titles = [s.headline, ...s.sources.map((x) => x.title).filter((t) => t !== s.headline)];
  let i = 0;
  for (const title of titles) {
    const here = new Set<string>(), words = title.replace(/[’']s\b/g, '').match(/[\p{L}\p{N}-]+/gu) ?? [];
    // Where Every Word Has A Capital, a capital does not show a name.
    const long = words.filter((w) => w.length > 3), loud = long.filter((w) => /^\p{Lu}/u.test(w)).length > long.length * 0.7;
    words.forEach((word, at) => {
      const [t] = tokens(word);
      if (!t || here.has(t) || /^\d+$/.test(t)) return;
      here.add(t);
      const had = n.get(t) ?? { word, count: 0, name: 0, first: i++ };
      had.count++;
      if (!loud && at && /^\p{Lu}/u.test(word)) had.name++;
      n.set(t, had);
    });
  }
  const worth = (x: { count: number; name: number }) => x.count + (x.name ? 0.35 * titles.length + 0.4 : 0);
  return [...n.values()].sort((a, b) => worth(b) - worth(a) || a.first - b.first).slice(0, most).map((x) => x.word).join(' ');
}

/** The article that fits a story, or none. It has to share its name and its words with the story. */
export function fits(s: Story, pages: Page[], year = new Date().getFullYear()): { title: string; text: string; url: string } | undefined {
  const words = [s.headline, s.summary, s.place, ...s.points, ...s.sources.map((x) => x.title), ...[s.known?.why, ...(s.known?.context ?? []), ...(s.known?.facts ?? [])].map((x) => x?.text ?? '')].join(' ');
  const about = new Set(tokens(words + (/\bU\.?N\.?\b/.test(words) ? ' United Nations' : '') + (/\bU\.?S\.?\b/.test(words) ? ' United States' : '')));
  let best: { title: string; text: string; url: string } | undefined, top = 1.7;
  for (const p of pages) {
    const text = firstLines(p.extract ?? '');
    if (wordCount(text) < 9 || wordCount(text) > 62 || DULL.test(p.title) || longAgo(p.title, words, year) || p.pageprops?.disambiguation !== undefined) continue;
    const name = tokens(p.title.replace(/\([^)]*\)/g, '')).filter((t) => !/^\d+(st|nd|rd|th)?$/.test(t)), hit = name.filter((t) => about.has(t)).length / Math.max(1, name.length);
    const both = [...new Set(tokens(text))].filter((t) => about.has(t)).length;
    // "UNIFIL" in the story and in the article is as good as the full name.
    const short = (p.extract ?? '').match(/\b[A-Z]{3,8}\b/g)?.some((x) => new RegExp(`\\b${x}\\b`).test(words)) ? 1 : 0;
    if ((hit < 0.5 && !short) || both < 3) continue;
    const score = Math.max(hit, short * 0.8) * 1.5 + Math.min(1.5, both / 6) + (p.index === 1 ? 0.5 : p.index === 2 ? 0.25 : 0) + (EVENT.test(p.title) ? 0.35 : 0);
    if (score > top) { top = score; best = { title: p.title, text, url: p.fullurl ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` }; }
  }
  return best;
}

const search = async (words: string): Promise<Page[]> => {
  const j = await wikimedia(settings.wikipedia, { generator: 'search', gsrsearch: words, gsrlimit: '5', gsrnamespace: '0', prop: 'extracts|info|pageprops', ppprop: 'disambiguation', inprop: 'url', exintro: '1', explaintext: '1', exlimit: '5', exsentences: '3' });
  return j.query?.pages ?? [];
};

/** Without a writer, what came before is taken from Wikipedia: the first lines of the article that fits, with a link. Asked once for every story. */
export async function addBackground(stories: Story[], state: State, at: number, log: (s: string) => void): Promise<void> {
  let asked = 0, found = 0, failed = 0;
  for (const s of stories) {
    const key = `story ${s.id}`;
    if (!state.intros[key]) {
      if (asked >= 220) continue;
      try {
        let page: ReturnType<typeof fits>;
        for (const most of [5, 3]) { const words = searchFor(s, most); if (!words) break; asked++; page = fits(s, await search(words)); if (page) break; }
        state.intros[key] = page ? { ...page, at } : { text: '', at };
        failed = 0;
      } catch (e) {
        // One slow answer costs one story. After three in a row the others wait for the next hour.
        if (++failed >= 3) { asked = 999; log(`Background: Wikipedia does not answer (${(e as Error).message}). The rest gets it next hour.`); }
        continue;
      }
    }
    const i = state.intros[key];
    if (!i.text) continue;
    const p = i as { title: string; text: string; url: string }, said: Said = { text: p.text, by: 'Wikipedia', url: p.url };
    s.known = { ...s.known, context: [said, ...(s.known?.context ?? [])].slice(0, 2) };
    s.more = [{ title: p.title, url: p.url }];
    found++;
  }
  log(`Background from Wikipedia for ${found} of ${stories.length} stories`);
}
