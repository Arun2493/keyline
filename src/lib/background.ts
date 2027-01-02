import { Platform } from 'react-native';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { EDITION_URL } from '../config';
import { useStore } from '../store';
import type { BigNews } from '../types';
import { flush } from './disk';
import { refresh } from './edition';
import { soundNews } from './guard';
import { getJson } from './json';
import { badWeather, bigNews, plan, tellable, trackNews, untold } from './reminders';
import { now } from './time';
import { speakUp } from './tongue';
import { refreshWeather } from './weather';

const NAME = 'hourly-edition';

/** Four times an hour the phone wakes the app for a moment. Then it asks for a tiny file with the big news. Once an hour it also gets
 *  the new edition, fresh recap text and the weather at the reader's places. The phone decides the exact time, and iPhones often wait
 *  until they are charging. */
if (Platform.OS !== 'web') {
  TaskManager.defineTask(NAME, async () => {
    try {
      await useStore.persist.rehydrate();
      await speakUp();
      let at: string | undefined;
      const big = EDITION_URL ? await getJson(EDITION_URL.replace(/[^/]*$/, 'big.json'), 12000, 2e5).then((x) => { at = (x as { at?: string })?.at; return soundNews((x as { big?: BigNews[] })?.big); }).catch(() => undefined) : undefined;
      await bigNews(big);
      // In another language the words of a new alert come with the edition, so it is fetched at once.
      const waits = at !== useStore.getState().full?.generatedAt && untold(big).some((b) => !tellable(b));
      if (waits || now() - useStore.getState().checkedAt > 50 * 60000) {
        await Promise.allSettled([refresh(true), refreshWeather(true)]);
        await speakUp();
        await plan();
        await bigNews(useStore.getState().edition?.big);
        await trackNews();
        await badWeather();
      }
      // The phone can close the app right after this.
      await flush();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function startHourly() {
  if (Platform.OS === 'web') return;
  try {
    await BackgroundTask.registerTaskAsync(NAME, { minimumInterval: 15 });
  } catch {
    // Not available everywhere, for example in Expo Go. The app still updates while it is open.
  }
}
