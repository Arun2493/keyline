import { choiceName, homeOf, phoneLand } from '../store';
import type { Choice } from '../store';
import type { Place, Topic } from '../types';
import { COUNTRIES, countryName } from './geo';
import { homeFor, tongue } from './lang';

/** A section at the top of Today: the top stories, the town of the reader, or anything that can be chosen. */
export type Section = 'top' | 'local' | Choice;

const SHORT: Record<string, string> = { US: 'US', GB: 'UK', AE: 'UAE' };
/** 🇮🇳 for IN. A computer without these pictures shows the two letters. */
export const flag = (iso: string) => (/^[A-Z]{2}$/.test(iso) ? String.fromCodePoint(...[...iso].map((x) => 0x1f1a5 + x.charCodeAt(0))) : '');
const LANDS = new Map(Object.keys(COUNTRIES).map((iso) => [countryName(iso), iso]));
/** England, Scotland and Wales play on their own, and their flags are written in another way. */
const HOME_NATIONS: Record<string, string> = { England: 'gbeng', Scotland: 'gbsct', Wales: 'gbwls' };
/** The flag of a national team, or nothing for a club. */
export const teamFlag = (name: string): string => { const iso = LANDS.get(name) ?? (name === 'UAE' ? 'AE' : name === 'USA' ? 'US' : undefined), part = HOME_NATIONS[name]; return part ? String.fromCodePoint(0x1f3f4, ...[...part].map((c) => 0xe0000 + c.charCodeAt(0)), 0xe007f) : iso ? flag(iso) : ''; };
export const landIn = (t: Section) => (t.startsWith('in:') ? t.slice(3) : undefined);
export const sectionName = (t: Section, home?: Place) => {
  const iso = landIn(t);
  return t === 'top' ? 'Top' : t === 'local' ? (home ? home.name.replace(/^Near /, '') : 'Near you') : iso ? (tongue() === 'en' ? SHORT[iso] : undefined) ?? countryName(iso) : choiceName(t);
};

type Reader = { sections?: Section[]; fond?: Topic[]; tracks?: unknown[]; follows: string[]; mySources: unknown[]; home?: string; places: Place[] };
/** The sections in the order the reader wants, or in an order that suits most. "Top" always comes first and is not in the list. */
export function sectionsOf(s: Reader): Section[] {
  if (s.sections) return s.sections;
  // The country where the language is spoken comes first, and then the one where the reader is.
  const lands = [...new Set([homeFor(tongue(), phoneLand()), homeOf(s)?.country ?? phoneLand()])].filter((x): x is string => !!x);
  const fond = s.fond ?? [], rest: Topic[] = ['politics', 'world', 'business', 'sport', 'entertainment', 'lifestyle', 'tech', 'health', 'science', 'climate', 'culture'];
  return ['local', ...lands.map((x) => `in:${x}` as const), ...fond, 'good', 'few', ...(s.follows.length || s.tracks?.length ? ['following' as const] : []), ...(s.mySources.length ? ['mine' as const] : []), ...rest.filter((t) => !fond.includes(t))];
}
/** Everything that can be a section, besides countries. */
export const ALL_SECTIONS: Section[] = ['local', 'good', 'few', 'following', 'mine', 'politics', 'world', 'business', 'sport', 'entertainment', 'lifestyle', 'tech', 'health', 'science', 'climate', 'culture', 'at:africa', 'at:asia', 'at:middle-east', 'at:europe', 'at:north-america', 'at:south-america', 'at:oceania'];
