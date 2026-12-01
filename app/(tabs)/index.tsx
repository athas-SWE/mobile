import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrayerRow } from '@/components/PrayerRow';
import {
  boundariesForDay,
  countdownParts,
  dateKey,
  dayCompletionCount,
  intervalProgress,
  isCompletedRecord,
  previousBoundary,
  recordKey,
  resolveNextPrayer,
  displayStatus,
} from '@/domain/prayers';
import { formatClockParts, formatGregorian, formatHijri, formatPrayerTime, formatRemaining } from '@/domain/format';
import { useLocale, usePrayer } from '@/state/PrayerContext';
import { colors, serif } from '@/theme';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { text, rtl, row, language } = useLocale();
  const {
    ready,
    now,
    location,
    locationStatus,
    todayTimes,
    tomorrowTimes,
    yesterdayTimes,
    completions,
    markCompleted,
    undoCompletion,
    syncStatus,
  } = usePrayer();

  const today = dateKey(now);
  const model = useMemo(() => {
    if (!todayTimes || !tomorrowTimes || !yesterdayTimes) return null;
    const next = resolveNextPrayer(todayTimes, tomorrowTimes.prayers[0].time, now);
    const previous = previousBoundary(todayTimes, yesterdayTimes.prayers[4].time, next);
    const boundaries = boundariesForDay(todayTimes, tomorrowTimes.prayers[0].time);
    const prayers = todayTimes.prayers.map((prayer) => ({
      ...prayer,
      status: displayStatus({
        date: today,
        today,
        prayerTime: prayer.time,
        nextBoundary: boundaries[prayer.name],
        now,
        completed: isCompletedRecord(completions[recordKey(today, prayer.name)]),
      }),
    }));
    return {
      next,
      progress: intervalProgress(previous, next.time, now),
      countdown: countdownParts(next.time, now),
      prayers,
      completed: dayCompletionCount(today, (date, prayer) => isCompletedRecord(completions[recordKey(date, prayer)])),
    };
  }, [todayTimes, tomorrowTimes, yesterdayTimes, now, completions, today]);

  if (!ready) {
    return (
      <View style={[styles.loading, { paddingTop: insets.top }]}>
        <StatusBar style="light" />
        <Text style={styles.brand}>{text.appName}</Text>
        <Text style={styles.loadingText}>{text.loading}</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { paddingTop: insets.top + 18 }]}>
          <Text style={[styles.brand, { textAlign: rtl ? 'right' : 'left' }]}>{text.appName}</Text>
          <Text style={[styles.greeting, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={2}>
            {text.greeting}
          </Text>
          <View style={[styles.locationRow, { flexDirection: row }]}>
            <Ionicons name="location-sharp" size={14} color={colors.gold} />
            <Text style={styles.location} numberOfLines={1} ellipsizeMode="tail">
              {location?.label ?? (locationStatus === 'loading' ? text.findingLocation : text.locationNeeded)}
            </Text>
          </View>
          <Text style={[styles.date, { textAlign: rtl ? 'right' : 'left' }]}>{formatGregorian(now, language)}</Text>
          <Text style={[styles.hijri, { textAlign: rtl ? 'right' : 'left' }]}>{formatHijri(now, language)}</Text>

          {model ? (
            <View style={styles.nextBlock}>
              <Text style={styles.kicker}>{text.nextPrayer}</Text>
              <Text testID="home-next-prayer" style={styles.nextName}>
                {text.prayers[model.next.name]}
              </Text>
              <Text testID="home-countdown" style={styles.clock} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
                {formatClockParts(model.countdown)}
              </Text>
              <View style={styles.track}>
                <View style={[styles.trackFill, { width: `${Math.round(model.progress * 100)}%` }]} />
              </View>
              <View style={[styles.metaRow, { flexDirection: row }]}>
                <View style={styles.meta}>
                  <Text style={[styles.metaLabel, { textAlign: rtl ? 'right' : 'left' }]}>{text.prayerTime}</Text>
                  <Text style={[styles.metaValue, { textAlign: rtl ? 'right' : 'left' }]}>
                    {formatPrayerTime(model.next.time, language)}
                  </Text>
                </View>
                <View style={styles.meta}>
                  <Text style={[styles.metaLabel, { textAlign: rtl ? 'left' : 'right' }]}>{text.remaining}</Text>
                  <Text
                    testID="home-remaining"
                    numberOfLines={2}
                    style={[styles.metaValue, { textAlign: rtl ? 'left' : 'right' }]}>
                    {formatRemaining(model.countdown, language)}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.emptyNext}>
              <Text style={styles.emptyTitle}>{text.locationNeeded}</Text>
              <Text style={styles.emptyBody}>{text.locationNeededBody}</Text>
              <Pressable
                style={[styles.emptyButton, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]}
                onPress={() => router.push('/settings')}>
                <Text style={styles.emptyButtonText}>{text.chooseLocation}</Text>
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.sheet}>
          {model ? (
            <>
              <View style={[styles.sectionHead, { flexDirection: row }]}>
                <Text style={styles.sectionTitle} numberOfLines={1}>
                  {text.todaysSalah}
                </Text>
                <Text testID="daily-progress" style={styles.sectionMeta} numberOfLines={1}>
                  {text.ofFive(model.completed)} · {Math.round((model.completed / 5) * 100)}%
                </Text>
              </View>
              <View style={styles.dayTrack}>
                <View style={[styles.dayFill, { width: `${(model.completed / 5) * 100}%` }]} />
              </View>
              {model.prayers.map((prayer) => (
                <PrayerRow
                  key={prayer.name}
                  name={prayer.name}
                  primary={text.prayers[prayer.name]}
                  secondary={text.prayersArabic[prayer.name]}
                  timeLabel={formatPrayerTime(prayer.time, language)}
                  status={prayer.status}
                  highlighted={prayer.name === model.next.name && prayer.time.getTime() === model.next.time.getTime()}
                  text={text}
                  rtl={rtl}
                  onMark={() => void markCompleted(today, prayer.name)}
                  onUndo={() => void undoCompletion(today, prayer.name)}
                />
              ))}
            </>
          ) : null}
          {syncStatus === 'offline' ? <Text style={styles.syncNote}>{text.savedOnDevice}</Text> : null}
          {syncStatus === 'syncing' ? <Text style={styles.syncNote}>{text.syncing}</Text> : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  scroll: {
    paddingBottom: 28,
  },
  loading: {
    flex: 1,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 15,
  },
  header: {
    backgroundColor: colors.green,
    paddingHorizontal: 22,
    paddingBottom: 28,
  },
  brand: {
    color: colors.gold,
    fontSize: 13,
    letterSpacing: 2.4,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  greeting: {
    marginTop: 10,
    color: colors.white,
    fontFamily: serif,
    fontSize: 34,
    lineHeight: 40,
  },
  locationRow: {
    marginTop: 12,
    alignItems: 'center',
    gap: 6,
  },
  location: {
    flex: 1,
    minWidth: 0,
    color: 'rgba(255,255,255,0.92)',
    fontSize: 15,
    includeFontPadding: false,
  },
  date: {
    marginTop: 14,
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14,
  },
  hijri: {
    marginTop: 3,
    color: colors.goldSoft,
    fontSize: 14,
  },
  nextBlock: {
    marginTop: 28,
    alignItems: 'center',
  },
  kicker: {
    color: 'rgba(255,255,255,0.62)',
    fontSize: 12,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  nextName: {
    marginTop: 4,
    color: colors.gold,
    fontFamily: serif,
    fontSize: 42,
    lineHeight: 48,
  },
  clock: {
    marginTop: 2,
    alignSelf: 'stretch',
    textAlign: 'center',
    color: colors.white,
    fontSize: 52,
    lineHeight: 60,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
    includeFontPadding: false,
  },
  track: {
    marginTop: 16,
    height: 3,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 99,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    backgroundColor: colors.gold,
  },
  metaRow: {
    marginTop: 16,
    width: '100%',
  },
  meta: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  metaLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metaValue: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyNext: {
    marginTop: 28,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  emptyTitle: {
    color: colors.white,
    fontSize: 18,
    fontFamily: serif,
  },
  emptyBody: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 14,
    lineHeight: 20,
  },
  emptyButton: {
    marginTop: 4,
    backgroundColor: colors.gold,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  emptyButtonText: {
    color: colors.greenDark,
    fontWeight: '700',
  },
  sheet: {
    marginTop: -16,
    backgroundColor: colors.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 22,
    minHeight: 280,
  },
  sectionHead: {
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    flexShrink: 1,
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  sectionMeta: {
    flexShrink: 0,
    color: colors.green,
    fontWeight: '700',
    fontSize: 13,
  },
  dayTrack: {
    height: 4,
    backgroundColor: colors.line,
    borderRadius: 99,
    overflow: 'hidden',
    marginBottom: 14,
  },
  dayFill: {
    height: '100%',
    backgroundColor: colors.greenMid,
  },
  syncNote: {
    marginTop: 8,
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
  },
});
