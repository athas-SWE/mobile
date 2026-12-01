import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PrayerName, PrayerStatus } from '@/domain/prayers';
import { statusLabel, type Copy } from '@/i18n/strings';
import { colors, serif } from '@/theme';

const ICONS: Record<PrayerName, keyof typeof Ionicons.glyphMap> = {
  fajr: 'moon-outline',
  dhuhr: 'sunny-outline',
  asr: 'partly-sunny-outline',
  maghrib: 'cloudy-night-outline',
  isha: 'moon',
};

export function PrayerRow({
  name,
  primary,
  secondary,
  timeLabel,
  status,
  highlighted,
  text,
  rtl,
  onMark,
  onUndo,
}: {
  name: PrayerName;
  primary: string;
  secondary: string;
  timeLabel: string;
  status: PrayerStatus;
  highlighted: boolean;
  text: Copy;
  rtl: boolean;
  onMark: () => void;
  onUndo: () => void;
}) {
  const completed = status === 'completed';
  const rowDirection = rtl ? 'row-reverse' : 'row';
  const align = rtl ? 'right' : 'left';
  const ink = highlighted ? colors.white : colors.ink;
  const muted = highlighted ? 'rgba(255,255,255,0.75)' : colors.muted;
  const statusColor =
    status === 'missed' ? (highlighted ? colors.goldSoft : colors.missed) : muted;

  return (
    <View
      testID={`prayer-row-${name}`}
      style={[styles.card, highlighted && styles.highlighted, { flexDirection: rowDirection }]}>
      <View style={[styles.icon, { backgroundColor: highlighted ? 'rgba(255,255,255,0.12)' : colors.greenSoft }]}>
        <Ionicons name={ICONS[name]} size={20} color={highlighted ? colors.goldSoft : colors.green} />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.name, { color: ink, textAlign: align, fontFamily: serif }]} numberOfLines={1}>
          {primary}
        </Text>
        <Text style={[styles.secondary, { color: muted, textAlign: align }]} numberOfLines={1}>
          {secondary}
        </Text>
        {status !== 'completed' ? (
          <Text style={[styles.status, { color: statusColor, textAlign: align }]}>{statusLabel(status, text)}</Text>
        ) : null}
      </View>
      <View style={[styles.side, { alignItems: rtl ? 'flex-start' : 'flex-end' }]}>
        <Text style={[styles.time, { color: highlighted ? colors.goldSoft : colors.ink }]} numberOfLines={1}>
          {timeLabel}
        </Text>
        {completed ? (
          <Pressable
            testID={`undo-${name}`}
            onPress={onUndo}
            hitSlop={8}
            style={[styles.undoHit, { flexDirection: rowDirection }]}>
            <View style={[styles.check, highlighted && styles.checkOnDark]}>
              <Ionicons name="checkmark" size={16} color={colors.white} />
            </View>
            <Text style={[styles.undo, { color: highlighted ? colors.goldSoft : colors.missed }]}>{text.undo}</Text>
          </Pressable>
        ) : (
          <Pressable
            testID={`mark-${name}`}
            onPress={onMark}
            style={[styles.mark, highlighted && styles.markOnDark]}>
            <Text style={[styles.markText, highlighted && styles.markTextOnDark]} numberOfLines={1}>
              {status === 'pending' ? text.markDone : text.mark}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  highlighted: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    fontSize: 18,
    includeFontPadding: false,
  },
  secondary: {
    fontSize: 13,
    includeFontPadding: false,
  },
  status: {
    fontSize: 12,
    fontWeight: '700',
  },
  side: {
    alignItems: 'flex-end',
    gap: 6,
    maxWidth: '46%',
    flexShrink: 0,
  },
  time: {
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    includeFontPadding: false,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.greenMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOnDark: {
    backgroundColor: colors.gold,
  },
  undoHit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  undo: {
    fontSize: 12,
    fontWeight: '600',
  },
  mark: {
    backgroundColor: colors.green,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    maxWidth: '100%',
  },
  markOnDark: {
    backgroundColor: colors.gold,
  },
  markText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  markTextOnDark: {
    color: colors.greenDark,
  },
});
