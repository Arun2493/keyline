import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Edition, Story } from '../types';
import { dayKey } from './recap';
import { now } from './time';

/** Keeps a week of stories on the phone, one bundle per day, so recaps work without a server. */
const KEY = 'keyline-day-';

export async function remember(e: Edition): Promise<void> {
  try {
    const byDay = new Map<string, Story[]>();
    for (const s of e.stories) {
      const k = dayKey(Date.parse(s.publishedAt));
      byDay.set(k, [...(byDay.get(k) ?? []), { ...s, points: [], words: [], sources: s.sources.slice(0, 1), posts: undefined }]);
    }
    for (const [k, list] of byDay) {
      const old: Story[] = JSON.parse((await AsyncStorage.getItem(KEY + k)) ?? '[]');
      const all = new Map(old.map((s) => [s.id, s]));
      for (const s of list) all.set(s.id, s);
      await AsyncStorage.setItem(KEY + k, JSON.stringify([...all.values()].slice(-140)));
    }
    const limit = dayKey(now() - 9 * 864e5);
    const stale = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(KEY) && k.slice(KEY.length) < limit);
    if (stale.length) await AsyncStorage.multiRemove(stale);
  } catch {
    // Storage can be full or blocked. The app still works, only recaps get shorter.
  }
}

export async function lastDays(days = 8): Promise<Story[]> {
  try {
    const keys = Array.from({ length: days }, (_, i) => KEY + dayKey(now() - i * 864e5));
    const rows = await AsyncStorage.multiGet(keys);
    return rows.flatMap(([, v]) => (v ? (JSON.parse(v) as Story[]) : []));
  } catch {
    return [];
  }
}
