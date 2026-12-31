import { choiceName, homeOf } from '../store';
import type { Choice } from '../store';
import type { Place } from '../types';
import { COUNTRIES, countryName } from './geo';

/** A section at the top of Today: the top stories, the town of the reader, or anything that can be chosen. */
export type Section = 'top' | 'local' | Choice;

/** The country in the settings of the phone: "en-US" is the United States. */
export function phoneLand(): string | undefined {
  try {
    const nav = (globalThis as { navigator?: { language?: string } }).navigator, name = nav?.language ?? new Intl.DateTimeFormat().resolvedOptions().locale, iso = /[-_]([A-Z]{2})\b/.exec(name)?.[1];
    return iso && COUNTRIES[iso] ? iso : undefined;
  } catch { return undefined; }
}
const SHORT: Record<string, string> = { US: 'US', GB: 'UK', AE: 'UAE' };
/** 🇮🇳 for IN. A computer without these pictures shows the two letters. */
export const flag = (iso: string) => (/^[A-Z]{2}$/.test(iso) ? String.fromCodePoint(...[...iso].map((x) => 0x1f1a5 + x.charCodeAt(0))) : '');
export const landIn = (t: Section) => (t.startsWith('in:') ? t.slice(3) : undefined);
export const sectionName = (t: Section, home?: Place) => {
  const iso = landIn(t);
  return t === 'top' ? 'Top' : t === 'local' ? (home ? home.name.replace(/^Near /, '') : 'Near you') : iso ? SHORT[iso] ?? countryName(iso) : choiceName(t);
};

type Reader = { sections?: Section[]; follows: string[]; mySources: unknown[]; home?: string; places: Place[] };
/** The sections in the order the reader wants, or in an order that suits most. "Top" always comes first and is not in the list. */
export function sectionsOf(s: Reader): Section[] {
  if (s.sections) return s.sections;
  const land = homeOf(s)?.country ?? phoneLand();
  return ['local', ...(land ? [`in:${land}` as const] : []), ...(s.follows.length ? ['following' as const] : []), ...(s.mySources.length ? ['mine' as const] : []), 'politics', 'world', 'business', 'sport', 'entertainment', 'lifestyle', 'tech', 'health', 'science', 'climate', 'culture'];
}
/** Everything that can be a section, besides countries. */
export const ALL_SECTIONS: Section[] = ['local', 'following', 'mine', 'politics', 'world', 'business', 'sport', 'entertainment', 'lifestyle', 'tech', 'health', 'science', 'climate', 'culture', 'at:africa', 'at:asia', 'at:middle-east', 'at:europe', 'at:north-america', 'at:south-america', 'at:oceania'];
