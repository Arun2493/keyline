import * as Location from 'expo-location';
import { homeOf, useStore } from '../store';
import type { Place } from '../types';
import { allPlaces, nearestPlace } from './places';

/**
 * Asks the phone where it is. An approximate position is enough. It is turned into the nearest town right here on the phone,
 * and only the town is kept.
 */
export async function findMe(ask = true): Promise<Place | 'no' | 'lost'> {
  try {
    const may = ask ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
    if (!may.granted) return 'no';
    const last = await Location.getLastKnownPositionAsync({ maxAge: 3600000, requiredAccuracy: 20000 }).catch(() => null);
    const spot = last ?? (await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), new Promise<null>((r) => setTimeout(() => r(null), 15000))]));
    return spot ? nearestPlace(await allPlaces(), spot.coords.latitude, spot.coords.longitude) : 'lost';
  } catch { return 'lost'; }
}

let looked = 0;
/** For readers who let the phone find their place: looks again when the app opens, at most once in half an hour. Never asks. */
export async function followMe(): Promise<void> {
  const st = useStore.getState();
  if (!st.home || !st.homeMoves || Date.now() - looked < 30 * 60000) return;
  looked = Date.now();
  const p = await findMe(false), now = useStore.getState();
  if (typeof p !== 'string' && now.homeMoves && p.id !== homeOf(now)?.id) now.setHome(p, true);
}
