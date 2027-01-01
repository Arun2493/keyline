import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { EDITION_URL, PREVIEW } from '../config';
import { useStore } from '../store';
import type { Edition } from '../types';
import { getJson } from './json';
import { phoneTongue, speak, Table, tongueOf } from './lang';

/** Gets the words of the reader's language from the newsroom and keeps them on the phone, so the app also speaks it without a connection. */
const KEY = 'keyline-words';
const MOST = 40000;

/** What comes from outside is checked before it is used: only texts, not too long and not too many. */
export function soundTable(raw: unknown, code: string): Table | undefined {
  const t = raw as Partial<Table> | null;
  if (!t || typeof t !== 'object' || t.code !== code || typeof t.at !== 'string') return undefined;
  const texts = (x: unknown) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, v]) => k.length < 700 && typeof v === 'string' && v && v.length < 2000).slice(0, MOST)) as Record<string, string>;
  return { code, at: t.at.slice(0, 40), ui: texts(t.ui), lines: texts(t.lines) };
}

/** The language the reader chose, or that of the phone. */
export function wanted(): string {
  const own = useStore.getState().settings.lang;
  if (own && tongueOf(own)) return own;
  const nav = Platform.OS === 'web' ? (globalThis.navigator as { languages?: readonly string[]; language?: string } | undefined) : undefined;
  try { return phoneTongue(nav ? [...(nav.languages ?? []), nav.language] : [Intl.DateTimeFormat().resolvedOptions().locale]); } catch { return 'en'; }
}

let kept: Table | undefined;
/** The words change, and with them what of the news can be shown. */
const show = (t?: Table) => { kept = t; speak(t); const { set, full } = useStore.getState(); set({ tongue: t ? `${t.code} ${t.at}` : 'en', ...(full ? { edition: full } : {}) }); };
const wordsOf = async (code: string) => soundTable(await getJson(EDITION_URL.replace(/[^/]*$/, `lang/${code}.json`)), code);
const keep = (t: Table) => void AsyncStorage.setItem(KEY, JSON.stringify(t)).catch(() => {});
/**
 * The words for an edition that has just arrived, so that both come onto the screen together and no page is half in English for a moment.
 * False when they did not come: then the old edition stays with its old words. In English there is nothing to get.
 */
export async function wordsFor(e: Edition): Promise<{ tongue?: string } | false> {
  const code = wanted();
  if (code === 'en' || PREVIEW || !EDITION_URL || !e.tongues?.includes(code) || (kept?.code === code && kept.at === e.generatedAt)) return {};
  const t = await wordsOf(code).catch(() => undefined);
  if (!t || wanted() !== code) return kept?.code === code ? false : {};
  kept = t;
  speak(t);
  keep(t);
  return { tongue: `${t.code} ${t.at}` };
}

let busy: { code: string; job: Promise<boolean> } | undefined;
/** Brings the app into the language of the reader. True when its words are there. */
export function speakUp(): Promise<boolean> {
  const code = wanted();
  if (busy?.code === code) return busy.job;
  const job = go(code).catch(() => kept?.code === code).finally(() => { if (busy?.job === job) busy = undefined; });
  busy = { code, job };
  return job;
}
async function go(code: string): Promise<boolean> {
  if (code === 'en' || PREVIEW || !EDITION_URL) { if (kept) show(); return code === 'en'; }
  if (kept?.code !== code) {
    const old = soundTable(JSON.parse((await AsyncStorage.getItem(KEY).catch(() => null)) ?? 'null'), code);
    if (old && wanted() === code) show(old);
  }
  const { full: e } = useStore.getState(), edition = e?.generatedAt;
  // This edition does not speak it.
  if (e && !e.tongues?.includes(code)) return kept?.code === code;
  if (kept?.code === code && kept.at === edition) return true;
  const fresh = await wordsOf(code);
  if (!fresh || wanted() !== code) return kept?.code === code;
  if (kept?.code !== code || fresh.at !== kept.at) {
    show(fresh);
    keep(fresh);
  }
  return true;
}
