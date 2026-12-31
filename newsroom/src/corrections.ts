import { readFileSync } from 'node:fs';
import { leftOut } from '../../src/lib/skip';
import type { Story } from '../../src/types';
import { realKeyline } from './check';
import { settings } from './settings';
import type { State } from './state';

type Words = Partial<Pick<Story, 'headline' | 'summary' | 'keyline' | 'why' | 'hook' | 'shift' | 'who' | 'background' | 'next' | 'points'>>;
/** What the publisher decides by hand, in newsroom/corrections.json. Saving that file on GitHub starts a new edition at once. */
export interface Corrections {
  /** Ids of stories, opinions or fact checks to take down. The id is in every "Report a mistake" email. */
  hide: string[];
  /** Story id, then the parts to replace, such as { "summary": "The right words." } */
  fix: Record<string, Words>;
  /** Ids of stories whose photo does not fit. They get a drawing. */
  noPhoto: string[];
  /** Websites to leave out, such as "example.com". For outlets that ask not to be included. */
  skipSites: string[];
}

export function readCorrections(log: (s: string) => void): Corrections {
  try {
    const c = JSON.parse(readFileSync(settings.corrections, 'utf8')) as Partial<Corrections>;
    return { hide: c.hide ?? [], fix: c.fix ?? {}, noPhoto: c.noPhoto ?? [], skipSites: (c.skipSites ?? []).map((s) => s.toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '').replace(/\/.*$/, '')) };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') log(`corrections.json could not be read, so nothing in it counts: ${(e as Error).message}`);
    return { hide: [], fix: {}, noPhoto: [], skipSites: [] };
  }
}
export const skipped = (url: string, c: Corrections) => leftOut(url, c.skipSites);

/** Puts the corrections into our own memory, so recaps and later editions are right as well. */
export function applyCorrections(state: State, c: Corrections) {
  const gone = new Set(c.hide);
  for (const [id, words] of Object.entries(c.fix)) {
    const s = state.briefs[id]?.story;
    if (!s) continue;
    Object.assign(s, words);
    if (!s.summary.includes(s.keyline)) s.keyline = realKeyline(s.summary, s.keyline);
  }
  for (const id of c.noPhoto) {
    const s = state.briefs[id]?.story;
    if (s) { delete s.picture; s.photos = []; }
  }
  const touched = [...gone, ...Object.keys(c.fix)];
  const text = JSON.stringify(state.week ?? {}) + JSON.stringify(state.day ?? {});
  // A recap that used one of these stories is written again.
  if (touched.some((id) => text.includes(`"${id}"`))) { delete state.week; delete state.day; }
}
