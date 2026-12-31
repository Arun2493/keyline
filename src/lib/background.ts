import { Platform } from 'react-native';
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { useStore } from '../store';
import { refresh } from './edition';
import { badWeather, bigNews, plan } from './reminders';
import { speakUp } from './tongue';
import { refreshWeather } from './weather';

const NAME = 'hourly-edition';

/** Once an hour the phone wakes the app for a moment: new edition, fresh recap text, big news, the weather at the reader's places.
 *  The phone decides the exact time. iPhones often wait until they are charging. */
if (Platform.OS !== 'web') {
  TaskManager.defineTask(NAME, async () => {
    try {
      await useStore.persist.rehydrate();
      await Promise.allSettled([refresh(true), refreshWeather(true)]);
      await speakUp();
      const { edition, fresh } = useStore.getState();
      await plan();
      if (edition) await bigNews(edition, fresh);
      await badWeather();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function startHourly() {
  if (Platform.OS === 'web') return;
  try {
    await BackgroundTask.registerTaskAsync(NAME, { minimumInterval: 60 });
  } catch {
    // Not available everywhere, for example in Expo Go. The app still updates while it is open.
  }
}
