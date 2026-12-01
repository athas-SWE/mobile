import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrayerRow } from '@/components/PrayerRow';
import { formatGregorian, formatHijri, formatPrayerTime } from '@/domain/format';
import {
  addDays,
  boundariesForDay,
  computeDayPrayers,
  dateKey,
  dayCompletionCount,
  displayStatus,
  isCompletedRecord,
  parseDateKey,
  recordKey,
} from '@/domain/prayers';
import { useLocale, usePrayer } from '@/state/PrayerContext';
import { colors, serif } from '@/theme';

export default function DayScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ date?: string }>();
  const date = typeof params.date === 'string' ? params.date : '';
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const { text, rtl, row, language } = useLocale();
  const { now, location, settings, completions, markCompleted, undoCompletion } = usePrayer();

  const model = useMemo(() => {
    if (!valid || !location) return null;
    const day = parseDateKey(date);
    const times = computeDayPrayers(location.lat, location.lng, day, settings.calculationMethod, settings.madhab);
    const next = computeDayPrayers(
      location.lat,
      location.lng,
      addDays(day, 1),
      settings.calculationMethod,
      settings.madhab,
    );
    const boundaries = boundariesForDay(times, next.prayers[0].time);
    const today = dateKey(now);
    return {
      times,
      completed: dayCompletionCount(date, (dayKey, prayer) => isCompletedRecord(completions[recordKey(dayKey, prayer)])),
      prayers: times.prayers.map((prayer) => ({
        ...prayer,
        status: displayStatus({
          date,
          today,
          prayerTime: prayer.time,
          nextBoundary: boundaries[prayer.name],
          now,
          completed: isCompletedRecord(completions[recordKey(date, prayer.name)]),
        }),
      })),
    };
  }, [valid, location, date, settings.calculationMethod, settings.madhab, completions, now]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <StatusBar style="dark" />
      <View style={[styles.top, { flexDirection: row }]}>
        <Pressable testID="day-back" onPress={() => router.back()} style={styles.back}>
          <Ionicons name={rtl ? 'chevron-forward' : 'chevron-back'} size={22} color={colors.green} />
        </Pressable>
        <Text style={styles.kicker}>{text.dayPrayers}</Text>
        <View style={styles.back} />
      </View>
      {valid ? (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}>
          <Text style={styles.date}>{formatGregorian(parseDateKey(date), language)}</Text>
          <Text style={styles.hijri}>{formatHijri(parseDateKey(date), language)}</Text>
          {model ? (
            <>
              <Text testID="day-progress" style={styles.progress}>
                {text.ofFive(model.completed)} · {Math.round((model.completed / 5) * 100)}%
              </Text>
              {model.prayers.map((prayer) => (
                <PrayerRow
                  key={prayer.name}
                  name={prayer.name}
                  primary={text.prayers[prayer.name]}
                  secondary={text.prayersArabic[prayer.name]}
                  timeLabel={formatPrayerTime(prayer.time, language)}
                  status={prayer.status}
                  highlighted={prayer.status === 'pending'}
                  text={text}
                  rtl={rtl}
                  onMark={() => void markCompleted(date, prayer.name)}
                  onUndo={() => void undoCompletion(date, prayer.name)}
                />
              ))}
            </>
          ) : (
            <Text style={styles.note}>{text.locationNeededBody}</Text>
          )}
        </ScrollView>
      ) : (
        <Text style={styles.note}>{text.back}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  top: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  back: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  date: {
    fontFamily: serif,
    fontSize: 28,
    color: colors.ink,
    marginTop: 8,
  },
  hijri: {
    color: colors.gold,
    marginTop: 4,
    marginBottom: 8,
    fontSize: 15,
  },
  progress: {
    color: colors.green,
    fontWeight: '700',
    marginBottom: 12,
  },
  note: {
    margin: 18,
    color: colors.muted,
    lineHeight: 20,
  },
});
