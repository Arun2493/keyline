import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PersistStorage, StorageValue } from 'zustand/middleware';
import type { Edition } from '../types';

/**
 * What the app keeps on the phone. The news is large and changes once an hour, while marks and settings are small and change with every
 * swipe. So they lie in two places: a swipe writes a few lines and not the whole edition again, which made slow phones stutter.
 */
const PART = 300000;
/** A phone gives back at most about 2 MB at once, so a long text lies there in pieces. */
export async function putLarge(key: string, text: string): Promise<void> {
  const n = Math.ceil(text.length / PART), old = Number(await AsyncStorage.getItem(`${key}#`)) || 0;
  // The number of pieces is written last. When something goes wrong before that, there is nothing to read instead of half a text.
  await AsyncStorage.removeItem(`${key}#`);
  for (let i = 0; i < n; i++) await AsyncStorage.setItem(`${key}#${i}`, text.slice(i * PART, (i + 1) * PART));
  for (let i = n; i < old; i++) await AsyncStorage.removeItem(`${key}#${i}`);
  await AsyncStorage.setItem(`${key}#`, String(n));
}
export async function getLarge(key: string): Promise<string | null> {
  const n = Number(await AsyncStorage.getItem(`${key}#`)) || 0;
  if (!n || n > 40) return null;
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => AsyncStorage.getItem(`${key}#${i}`)));
  return parts.every((x) => x !== null) ? parts.join('') : null;
}
async function drop(key: string) { await AsyncStorage.multiRemove((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(`${key}#`))); }

const NEWS = 'keyline-news', WORDS = 'keyline-words';
type Kept = { edition?: Edition };
let next: { name: string; value: StorageValue<Kept> } | undefined, timer: ReturnType<typeof setTimeout> | undefined, lies: Edition | undefined, job: Promise<void> = Promise.resolve();

async function write({ name, value }: NonNullable<typeof next>) {
  const { edition, ...state } = value.state, small = JSON.stringify({ ...value, state });
  try {
    await AsyncStorage.setItem(name, small);
  } catch {
    // The room is full. The marks and settings of the reader matter more than a copy of the news.
    await drop(NEWS); await drop(WORDS); lies = undefined;
    await AsyncStorage.setItem(name, small).catch(() => {});
    return;
  }
  if (edition === lies) return;
  lies = edition;
  try { if (edition) await putLarge(NEWS, JSON.stringify(edition)); else await drop(NEWS); } catch { await drop(NEWS).catch(() => {}); }
}
/** Writes what still waits. Called when the app goes to the back, where it can be closed at any moment. */
export function flush(): Promise<void> {
  clearTimeout(timer);
  timer = undefined;
  const now = next;
  next = undefined;
  if (now) job = job.then(() => write(now)).catch(() => {});
  return job;
}

export const disk: PersistStorage<Kept> = {
  getItem: async (name) => {
    await flush();
    // The words of a language lay in one piece before.
    void AsyncStorage.removeItem(WORDS).catch(() => {});
    const [small, news] = await Promise.all([AsyncStorage.getItem(name), getLarge(NEWS).catch(() => null)]);
    if (!small) return null;
    const value = JSON.parse(small) as StorageValue<Kept>;
    // Before, the edition lay inside.
    if (!news) return value;
    lies = JSON.parse(news) as Edition;
    return { ...value, state: { ...value.state, edition: lies } };
  },
  setItem: (name, value) => { next = { name, value }; timer ??= setTimeout(() => void flush(), 700); },
  removeItem: async (name) => { await AsyncStorage.removeItem(name); await drop(NEWS); },
};
// A browser closes a page without asking. Its storage writes at once, so this moment is enough.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(); });
