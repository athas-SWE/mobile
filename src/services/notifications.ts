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
      await Notifications.setNotificationChannelAsync('prayer-times', {
        name: 'Prayer times',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!input.enabled) return;

    const permission = await Notifications.getPermissionsAsync();
    if (permission.status !== 'granted') return;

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
            data: { prayer: prayer.name, date: day.dateKey, kind: 'reminder' },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: when,
          },
        });
      }
    }
  } catch (error) {
    console.warn('Prayer reminders could not be scheduled.', error);
  }
}
