import { EDITION_URL, PREVIEW } from '../config';
import { useStore } from '../store';
import { soundStories } from './guard';
import { getJson } from './json';
import { HOMES } from './lang';

const busy = new Set<string>();
/** Gets more stories from a country, once for every edition. Without them the section shows what the edition has. */
export const openLand = (iso: string): Promise<void> => (/^[A-Z]{2}$/.test(iso) ? open(iso, `land/${iso}.json`) : Promise.resolve());
/** The important news from where a language is spoken, by the papers there. It is kept beside the countries under "~hi". */
export const openOwn = (code: string): Promise<void> => (HOMES[code] ? open(`~${code}`, `own/${code}.json`) : Promise.resolve());
async function open(iso: string, file: string): Promise<void> {
  const { edition, more } = useStore.getState(), at = edition?.generatedAt;
  if (PREVIEW || !EDITION_URL || !at || more[iso]?.at === at || busy.has(iso)) return;
  busy.add(iso);
  try {
    const x = (await getJson(EDITION_URL.replace(/[^/]*$/, file))) as { stories?: unknown };
    useStore.getState().set({ more: { ...useStore.getState().more, [iso]: { at, stories: soundStories(x?.stories) } } });
  } catch {
    // Not every country has more. Then the section shows what the edition has, and nobody asks again for this one.
    useStore.getState().set({ more: { ...useStore.getState().more, [iso]: { at, stories: more[iso]?.stories ?? [] } } });
  } finally { busy.delete(iso); }
}
