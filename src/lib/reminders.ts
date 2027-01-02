import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Choice, likes, markOf, useStore } from '../store';
import type { BigNews, Edition, Place, Story, Weather } from '../types';
import { speaks, stamp, tr } from './lang';
import { resting, restTest } from './rest';
import { nextAt, now, weekday } from './time';
import { moveOn, trackOf } from './tracks';
import { wanted } from './tongue';
import { degrees, headsUp, skyName, timeText, usesFahrenheit } from './weather';

const native = Platform.OS !== 'web';
const CHANNEL = 'recaps';
type Kind = 'morning' | 'evening' | 'weekly';

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function allowed(ask = false): Promise<boolean> {
  if (!native) return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Morning edition and recaps', importance: Notifications.AndroidImportance.DEFAULT });
      await Notifications.setNotificationChannelAsync('big', { name: 'Big news', importance: Notifications.AndroidImportance.HIGH });
      await Notifications.setNotificationChannelAsync('stories', { name: 'Stories you follow', importance: Notifications.AndroidImportance.DEFAULT });
      await Notifications.setNotificationChannelAsync('weather', { name: 'Bad weather', importance: Notifications.AndroidImportance.HIGH });
    }
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted && ask && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
    if (useStore.getState().mayRemind !== p.granted) useStore.getState().set({ mayRemind: p.granted });
    return p.granted;
  } catch {
    return false;
  }
}

const few = (list: string[], n = 3) => list.slice(0, n).join('. ');
/** "Kochi: 24° to 31°, thunderstorms." for the day of the reminder. */
export function weatherLine(date: Date, places: Place[], weather: Record<string, Weather>, f: boolean): string {
  const p = places[0], w = p && weather[p.id];
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const d = w && now() - Date.parse(w.at) < 36 * 3.6e6 ? w.days.find((x) => x.date === key) : undefined;
  return d ? `${p.name}: ${degrees(d.low, f)} to ${degrees(d.high, f)}, ${skyName(d.sky).toLowerCase()}.` : '';
}
/** The words of each reminder. `live` is false for days we cannot know yet. */
export function wording(kind: Kind, e: Edition | undefined, read: Record<string, number>, live: boolean, picks: Choice[] = []): { title: string; body: string } {
  const stories = (e?.stories ?? []).filter((s) => likes(s.topic, picks));
  const left = stories.filter((s) => markOf(s, read) !== 'read');
  if (kind === 'morning') {
    return { title: 'Your morning edition', body: live && stories.length ? `${few(stories.map((s) => s.headline), 2)}.` : 'The stories the world is talking about, in plain words.' };
  }
  if (kind === 'evening') {
    if (!live || !stories.length) return { title: 'The day around the world', body: 'Your recap is ready: what happened, what you read and what you missed.' };
    const done = stories.length - left.length;
    const start = done === 0 ? `${stories.length} stories today.` : left.length ? `You read ${done} of ${stories.length}.` : 'You read everything today.';
    return { title: `${weekday(now())} around the world`, body: `${start} ${left.length ? `Still to read: ${few(left.map((s) => s.headline), 2)}.` : 'Here is the day in one page.'}` };
  }
  const t = e?.week?.threads.map((x) => x.title) ?? [];
  return { title: 'Your week in one page', body: live && t.length ? `${few(t)}. See how each story moved, day by day.` : 'How the big stories moved, day by day, with a short quiz.' };
}

let planning: Promise<void> | null = null;
/** Sets the next two weeks of reminders. Runs after each update, so tonight's recap has today's news in it. */
export function plan(): Promise<void> {
  planning ??= doPlan().catch(() => {}).finally(() => { planning = null; });
  return planning;
}
async function doPlan() {
  if (!native) return;
  const { settings, edition, read, places, weather, picks } = useStore.getState();
  if (!(await allowed())) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const t = now();
  const add = async (kind: Kind, date: Date, live: boolean) => {
    const w = wording(kind, edition, read, live, picks);
    const sky = kind === 'morning' ? weatherLine(date, places, weather, usesFahrenheit(settings.fahrenheit)) : '';
    await Notifications.scheduleNotificationAsync({
      content: { title: tr(w.title), body: [sky, w.body].filter(Boolean).map(tr).join(' '), data: { open: kind === 'morning' ? 'today' : kind === 'evening' ? 'day' : 'week' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  };
  for (let d = 0; d < 14; d++) {
    if (settings.morning.on) await add('morning', nextAt(settings.morning.at, t, d), d === 0);
    if (settings.evening.on) await add('evening', nextAt(settings.evening.at, t, d), d === 0);
    if (settings.weekly.on) {
      const w = nextAt(settings.weekly.at, t, d);
      if (w.getDay() === 0) await add('weekly', w, d === 0);
    }
  }
}

/** Shows what a reminder looks like: a real one on a phone, a banner in the web preview. */
export async function example(kind: Kind) {
  const { edition, read, set, say, picks } = useStore.getState();
  const w = wording(kind, edition, read, true, picks);
  if (native && (await allowed(true))) {
    await Notifications.scheduleNotificationAsync({
      content: { title: tr(w.title), body: tr(w.body), data: { open: kind === 'morning' ? 'today' : kind === 'evening' ? 'day' : 'week' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, channelId: CHANNEL },
    });
    say('Coming in two seconds');
  } else {
    set({ alert: { title: w.title, body: w.body, period: kind === 'evening' ? 'day' : kind === 'weekly' ? 'week' : undefined, key: Date.now() } });
  }
}

/** Whether there is big news that this phone has not told yet, and may tell now. */
export function untold(list: BigNews[] | undefined): BigNews[] {
  const { settings, read, told, breaks } = useStore.getState(), t = now(), hour = new Date(t).getHours(), rests = restTest(resting(breaks, t), tr);
  return !settings.big || hour < 7 || hour >= 23 ? [] : (list ?? []).filter((b) => t - Date.parse(b.at) < 9 * 3.6e6 && !told.includes(b.id) && !read[b.id] && !rests(b));
}
/** In another language an alert waits until its words are on the phone. It never comes in English then. */
export const tellable = (b: BigNews) => (wanted() === 'en' || stamp() !== 'en') && speaks(b.headline) && speaks(b.text);
/** Switches the alerts on or off. What is in the app already is not told again. */
export async function turnBig(on: boolean): Promise<void> {
  const { setSettings, set, say, told, edition } = useStore.getState();
  if (on && native && !(await allowed(true))) return say('Allow notifications for this app in your phone’s settings first.');
  if (on) set({ told: [...new Set([...told, ...(edition?.big ?? []).map((b) => b.id)])].slice(-40) });
  setSettings({ big: on });
}
/** Shows the newest big news the way the phone will tell it. */
export async function exampleBig() {
  const { edition, set, say } = useStore.getState(), b = (edition?.big ?? []).find(tellable);
  if (!b) return say('No big news in the last days.');
  if (native && (await allowed(true))) {
    await Notifications.scheduleNotificationAsync({
      content: { title: tr(b.headline), body: tr(b.text), data: { open: 'today', story: b.id, big: true } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, channelId: 'big' },
    });
    say('Coming in two seconds');
  } else set({ alert: { title: b.headline, body: b.text, story: b.id, key: Date.now() } });
}

/** Tells about a story that most of the world covers, once and while it is new. The newsroom picks three a day at most. Nobody is woken up at night. */
export async function bigNews(list: BigNews[] | undefined) {
  const { read, told, set, breaks } = useStore.getState(), t = now(), rests = restTest(resting(breaks, t), tr);
  const news = (list ?? []).filter((b) => t - Date.parse(b.at) < 9 * 3.6e6 && !told.includes(b.id) && !read[b.id] && !rests(b));
  if (!news.length) return;
  if (!native) {
    // In a browser it shows on the page. The first visit already begins with the big stories.
    set({ told: [...told, ...news.map((b) => b.id)].slice(-40) });
    if (told.length) set({ alert: { title: news[0].headline, body: news[0].text, story: news[0].id, key: Date.now() } });
    return;
  }
  // One at a time. The next one comes a quarter of an hour later.
  const next = untold(list).find(tellable);
  if (!next || !(await allowed())) return;
  set({ told: [...told, next.id].slice(-40) });
  await Notifications.scheduleNotificationAsync({
    content: { title: tr(next.headline), body: tr(next.text), data: { open: 'today', story: next.id, big: true } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1, channelId: 'big' },
  });
}

/** Follows a story, or stops. On a phone it asks once whether it may tell. */
export async function toggleTrack(s: Story): Promise<void> {
  const { tracks, set, say } = useStore.getState();
  if (tracks.some((t) => t.id === s.id)) { set({ tracks: tracks.filter((t) => t.id !== s.id) }); return say('You no longer follow this story.'); }
  set({ tracks: [trackOf(s), ...tracks].slice(0, 30) });
  say(native && !(await allowed(true)) ? 'You follow this story. What is new stands behind the bell.' : 'You follow this story. We tell you when something new happens.');
}
let lastTrack = 0;
/** Tells what is new in the stories that the reader follows. One at a time, and not at night. Everything else waits behind the bell. */
export async function trackNews(): Promise<void> {
  const list = moveOn(useStore.getState().edition), x = list[0], hour = new Date(now()).getHours();
  if (!x || now() - lastTrack < 3e5) return;
  lastTrack = now();
  if (!native) return useStore.getState().set({ alert: { title: x.title, body: x.body, story: x.id, key: Date.now() } });
  if (hour < 7 || hour >= 23 || !(await allowed())) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: x.title, body: x.body, data: { open: 'today', story: x.id } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1, channelId: 'stories' },
  });
}

/** Heavy rain, storms, great heat or strong wind at one of the reader's places within a day. Each only once, three a day at most. */
export async function badWeather() {
  const { settings, places, weather, warned, set } = useStore.getState();
  if (!native || !settings.storms || !places.length || !(await allowed())) return;
  const f = usesFahrenheit(settings.fahrenheit), t = now();
  const kept = Object.fromEntries(Object.entries(warned).filter(([, at]) => t - at < 3 * 864e5));
  let room = 3 - Object.values(kept).filter((at) => t - at < 864e5).length;
  for (const p of places) {
    const w = weather[p.id];
    if (!w || t - Date.parse(w.at) > 3 * 3.6e6) continue;
    const news = [
      ...w.warnings.filter((x) => x.severe).map((x) => ({ key: x.title, title: x.title, text: 'Official warning of the National Weather Service.' })),
      ...headsUp(w, f).filter((h) => !h.key.startsWith('air')),
    ].filter((x) => !kept[`${p.id} ${x.key}`]);
    for (const x of news) {
      if (room <= 0) break;
      room--;
      kept[`${p.id} ${x.key}`] = t;
      await Notifications.scheduleNotificationAsync({
        content: { title: tr(`${x.title} in ${p.name}`), body: tr(x.text), data: { open: 'weather' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1, channelId: 'weather' },
      });
    }
  }
  set({ warned: kept });
}

export function openFrom(data: Record<string, unknown> | undefined) {
  const { set } = useStore.getState();
  if (data?.open === 'day' || data?.open === 'week') set({ tab: 'recap', recap: data.open });
  else if (data?.open === 'weather') set({ tab: 'world', world: 'earth' });
  else set({ tab: 'today', visit: undefined, unread: false, jump: typeof data?.story === 'string' ? data.story : undefined });
}
export function listenForTaps(): () => void {
  if (!native) return () => {};
  const first = Notifications.getLastNotificationResponse();
  if (first) openFrom(first.notification.request.content.data as Record<string, unknown>);
  const sub = Notifications.addNotificationResponseReceivedListener((r) => openFrom(r.notification.request.content.data as Record<string, unknown>));
  return () => sub.remove();
}

/** Asks the phone for permission and switches the evening and Sunday recaps on. */
export async function turnOnRecaps(big = false): Promise<void> {
  const { settings, setSettings, set, say } = useStore.getState();
  set({ offered: true });
  if (!native) return void example('evening');
  if (!(await allowed(true))) return say('Allow notifications for this app in your phone’s settings first.');
  setSettings({ evening: { ...settings.evening, on: true }, weekly: { ...settings.weekly, on: true } });
  if (big) await turnBig(true);
  await plan();
  say(`Your recap comes at ${timeText(settings.evening.at)}`);
}
