import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';

import { reminders, type Reminder } from '../core';
import { useGame } from '../storage/GameStore';

const CHANNEL_ID = 'reminders';

// Show reminders that fire while the app is open, too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let syncing = Promise.resolve();

/** Keeps the phone's scheduled local notifications equal to the Habits' reminders. Renders nothing; sits inside GameProvider. */
export function ReminderScheduler() {
  const { habits } = useGame().state;
  useEffect(() => {
    const wanted = reminders(habits);
    // Queued so a quick second save can't interleave with the first and schedule duplicates.
    syncing = syncing.then(() => sync(wanted)).catch((e) => console.warn('Reminders not scheduled', e));
  }, [habits]);
  return null;
}

async function sync(wanted: Reminder[]) {
  // Reminders are the app's only scheduled notifications, so replacing all of them covers off, edited and archived.
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!wanted.length) return;
  // Android 13+ shows the permission prompt only once a channel exists.
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Habit reminders',
    importance: Notifications.AndroidImportance.HIGH,
  });
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return;
  for (const { habitId, hour, minute, title, body } of wanted) {
    await Notifications.scheduleNotificationAsync({
      identifier: habitId,
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL_ID },
    });
  }
}
