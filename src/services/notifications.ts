import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { DayPrayers, PrayerName } from '@/domain/prayers';
import { copy, type Language } from '@/i18n/strings';

let handlerReady = false;

function ensureHandler() {
  if (handlerReady) return;
  handlerReady = true;
  // A reminder only informs the user. It must never record a prayer as completed.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  ensureHandler();
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

export async function schedulePrayerNotifications(input: {
  enabled: boolean;
  prayerNotifications: Record<PrayerName, boolean>;
  minutesBefore: number;
  language: Language;
  days: DayPrayers[];
}): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    ensureHandler();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('prayer-alarm', {
        name: 'Prayer alarm',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        vibrationPattern: [0, 500, 200, 500, 200, 800],
        enableVibrate: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        audioAttributes: {
          usage: Notifications.AndroidAudioUsage.ALARM,
          contentType: Notifications.AndroidAudioContentType.SONIFICATION,
        },
      });
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!input.enabled) return;

    const granted = await ensureNotificationPermission();
    if (!granted) return;

    const text = copy[input.language];
    const now = Date.now();

    for (const day of input.days) {
      for (const prayer of day.prayers) {
        if (!input.prayerNotifications[prayer.name]) continue;
        const when = new Date(prayer.time.getTime() - input.minutesBefore * 60_000);
        if (when.getTime() <= now) continue;

        const prayerName = text.prayers[prayer.name];
        await Notifications.scheduleNotificationAsync({
          content: {
            title: text.notificationTitle(prayerName),
            body:
              input.minutesBefore > 0
                ? text.notificationSoon(prayerName, input.minutesBefore)
                : text.notificationNow(prayerName),
            sound: 'defaultRingtone',
            priority: Notifications.AndroidNotificationPriority.MAX,
            vibrate: [0, 500, 200, 500, 200, 800],
            data: { prayer: prayer.name, date: day.dateKey, kind: 'alarm' },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: when,
            channelId: 'prayer-alarm',
          },
        });
      }
    }
  } catch (error) {
    console.warn('Prayer reminders could not be scheduled.', error);
  }
}
