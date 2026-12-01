import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dateKey, dayCompletionCount, isCompletedRecord, monthStats, recordKey } from '@/domain/prayers';
import { formatMonthYear } from '@/domain/format';
import { useLocale, usePrayer } from '@/state/PrayerContext';
import { colors, completionShade, serif } from '@/theme';

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const { text, rtl, row, language } = useLocale();
  const { now, completions } = usePrayer();
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));

  const today = dateKey(now);
  const stats = monthStats(cursor.getFullYear(), cursor.getMonth(), now, (date, prayer) =>
    isCompletedRecord(completions[recordKey(date, prayer)]),
  );

  const cells = useMemo(() => buildMonth(cursor), [cursor]);
  const monthKey = dateKey(cursor).slice(0, 7);
  const phrase =
    monthKey > today.slice(0, 7) ? text.upcomingMonth : monthKey < today.slice(0, 7) ? text.fullMonth : text.throughToday;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={[styles.kicker, { textAlign: rtl ? 'right' : 'left' }]}>{text.calendar}</Text>
        <View style={[styles.monthRow, { flexDirection: row }]}>
          <Pressable
            testID="calendar-prev"
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
            style={styles.chevron}
            hitSlop={6}>
            <Ionicons name={rtl ? 'chevron-forward' : 'chevron-back'} size={20} color={colors.green} />
          </Pressable>
          <Text style={styles.month} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {formatMonthYear(cursor, language)}
          </Text>
          <Pressable
            testID="calendar-next"
            onPress={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
            style={styles.chevron}
            hitSlop={6}>
            <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={20} color={colors.green} />
          </Pressable>
        </View>
        <Text style={styles.phrase}>{phrase}</Text>

        <View style={[styles.stats, { flexDirection: row }]}>
          <Stat testID="month-completed" value={String(stats.completed)} label={text.completedStat} />
          <Stat testID="month-remaining" value={String(stats.remaining)} label={text.remainingStat} />
          <Stat testID="month-percent" value={`${stats.percent}%`} label={text.completionStat} gold />
        </View>

        <View style={styles.board}>
        <View style={[styles.weekdays, { flexDirection: row }]}>
          {text.weekdays.map((day) => (
            <Text key={day} style={styles.weekday} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {day}
            </Text>
          ))}
        </View>
        <View style={[styles.grid, { flexDirection: row }]}>
          {cells.map((date, index) => {
            if (!date) return <View key={`empty-${index}`} style={styles.cellSlot} />;
            const key = dateKey(date);
            const future = key > today;
            const count = dayCompletionCount(key, (dayKey, prayer) =>
              isCompletedRecord(completions[recordKey(dayKey, prayer)]),
            );
            const shade = completionShade(count, future);
            const isToday = key === today;
            return (
              <Pressable
                key={key}
                testID={`calendar-day-${key}`}
                onPress={() => router.push({ pathname: '/day/[date]', params: { date: key } })}
                style={styles.cellSlot}>
                <View
                  style={[
                    styles.cell,
                    { backgroundColor: shade.background },
                    isToday && styles.today,
                    future && styles.future,
                  ]}>
                  <Text style={[styles.cellText, { color: shade.color }]}>{date.getDate()}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        </View>

        <View style={[styles.legend, { flexDirection: row }]}>
          <Legend color={colors.green} label={text.legendDone} />
          <Legend color="#7EAE96" label={text.legendPartial} />
          <Legend color="#E8E2D8" label={text.legendNone} />
          <Legend color={colors.white} label={text.legendFuture} bordered />
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label, gold, testID }: { value: string; label: string; gold?: boolean; testID: string }) {
  return (
    <View style={styles.stat}>
      <Text testID={testID} style={[styles.statValue, gold && styles.statGold]}>
        {value}
      </Text>
      <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
        {label}
      </Text>
    </View>
  );
}

function Legend({ color, label, bordered }: { color: string; label: string; bordered?: boolean }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }, bordered && styles.swatchBorder]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

function buildMonth(cursor: Date): Array<Date | null> {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const pad = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < pad; i += 1) cells.push(null);
  for (let day = 1; day <= days; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  kicker: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  monthRow: {
    marginTop: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  month: {
    flex: 1,
    minWidth: 0,
    textAlign: 'center',
    fontFamily: serif,
    fontSize: 28,
    color: colors.ink,
    includeFontPadding: false,
  },
  chevron: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  phrase: {
    textAlign: 'center',
    color: colors.muted,
    marginTop: 4,
    marginBottom: 16,
    fontSize: 13,
  },
  stats: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 16,
    marginBottom: 18,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: serif,
    fontSize: 28,
    color: colors.green,
  },
  statGold: {
    color: colors.gold,
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
    includeFontPadding: false,
  },
  weekdays: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  board: {
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 10,
    paddingBottom: 12,
  },
  cellSlot: {
    width: `${100 / 7}%`,
    height: 44,
    padding: 2,
  },
  cell: {
    flex: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  future: {
    borderWidth: 1,
    borderColor: colors.line,
  },
  today: {
    borderWidth: 2,
    borderColor: colors.gold,
  },
  cellText: {
    fontWeight: '700',
    fontSize: 14,
  },
  legend: {
    marginTop: 16,
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
    rowGap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '48%',
  },
  swatch: {
    width: 12,
    height: 12,
    borderRadius: 4,
  },
  swatchBorder: {
    borderWidth: 1,
    borderColor: colors.line,
  },
  legendLabel: {
    color: colors.muted,
    fontSize: 12,
  },
});
