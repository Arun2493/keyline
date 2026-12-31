import { EDITION_URL, PREVIEW } from '../config';
import { useStore } from '../store';
import { soundStories } from './guard';
import { getJson } from './json';

const busy = new Set<string>();
/** Gets more stories from a country, once for every edition. Without them the section shows what the edition has. */
export async function openLand(iso: string): Promise<void> {
  const { edition, more } = useStore.getState(), at = edition?.generatedAt;
  if (PREVIEW || !EDITION_URL || !at || !/^[A-Z]{2}$/.test(iso) || more[iso]?.at === at || busy.has(iso)) return;
  busy.add(iso);
  try {
    const x = (await getJson(EDITION_URL.replace(/[^/]*$/, `land/${iso}.json`))) as { stories?: unknown };
    useStore.getState().set({ more: { ...useStore.getState().more, [iso]: { at, stories: soundStories(x?.stories) } } });
  } catch {
    // Not every country has more. Then the section shows what the edition has, and nobody asks again for this one.
    useStore.getState().set({ more: { ...useStore.getState().more, [iso]: { at, stories: more[iso]?.stories ?? [] } } });
  } finally { busy.delete(iso); }
}
