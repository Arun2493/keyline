import type { BigNews } from '../../src/types';
import { settings } from './settings';
import type { State } from './state';

const HOUR = 3.6e6;
export interface Flash { id: string; at: number; head: string; of: string[]; big?: BigNews }
/** Stands on the site: when this edition was made, and what came between the editions of the last day. */
export interface FlashFile { made: number; list: Flash[] }

/** Nothing in this file is trusted: it comes back from the web. */
export function soundFlash(raw: unknown, at: number): FlashFile {
  const f = raw as Partial<FlashFile> | null, ok = (x: Partial<Flash>): x is Flash => typeof x?.id === 'string' && /^[a-z0-9]{4,40}$/i.test(x.id) && typeof x.head === 'string' && typeof x.at === 'number' && at - x.at < 30 * HOUR && x.at <= at + HOUR && Array.isArray(x.of) && x.of.every((y) => typeof y === 'string');
  return { made: typeof f?.made === 'number' ? f.made : 0, list: Array.isArray(f?.list) ? f.list.filter(ok).slice(0, 12) : [] };
}
/** What came between two editions keeps its name in the next one, and no phone tells it twice. */
export async function rememberFlash(state: State, at: number, log: (s: string) => void): Promise<FlashFile> {
  let f: FlashFile = { made: 0, list: [] };
  try { const r = await fetch(`${settings.site}/flash.json`, { signal: AbortSignal.timeout(15000), cache: 'no-store' }); if (r.ok) f = soundFlash(await r.json(), at); } catch { /* None yet. */ }
  for (const x of f.list) {
    ((state.names ??= {})[x.id] ??= { at: x.at, head: x.head, of: x.of });
    if (x.big && !(state.big ??= []).some((b) => b.id === x.id)) { state.big.push(x.big); state.big.sort((a, b) => Date.parse(a.at) - Date.parse(b.at)); }
  }
  if (f.list.length) log(`Between the editions: ${f.list.map((x) => x.head).join(' | ')}`);
  return f;
}

