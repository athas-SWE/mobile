import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CALCULATION_METHODS, PRAYER_ORDER } from '@/domain/prayers';
import { searchCities, type PlaceSuggestion } from '@/services/location';
import { ensureNotificationPermission } from '@/services/notifications';
import { useLocale, usePrayer } from '@/state/PrayerContext';
import { colors, serif } from '@/theme';

const OFFSETS = [30, 15, 10, 5, 0];

const PRESET_CITIES = [
  { id: 'makkah', label: 'Makkah', lat: 21.4225, lng: 39.8262 },
  { id: 'madinah', label: 'Madinah', lat: 24.4672, lng: 39.6111 },
  { id: 'cairo', label: 'Cairo', lat: 30.0444, lng: 31.2357 },
  { id: 'istanbul', label: 'Istanbul', lat: 41.0082, lng: 28.9784 },
  { id: 'jakarta', label: 'Jakarta', lat: -6.2088, lng: 106.8456 },
  { id: 'london', label: 'London', lat: 51.5074, lng: -0.1278 },
  { id: 'new-york', label: 'New York', lat: 40.7128, lng: -74.006 },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { text, rtl, row, language } = useLocale();
  const { settings, updateSettings, location, refreshGps, choosePlace, locationStatus } = usePrayer();
  const [cityQuery, setCityQuery] = useState('');
  const [cities, setCities] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  async function onNotificationToggle(enabled: boolean) {
    if (!enabled) {
      await updateSettings({ notificationsEnabled: false });
      return;
    }
    if (Platform.OS === 'web') {
      await updateSettings({ notificationsEnabled: true });
      return;
    }
    const granted = await ensureNotificationPermission();
    if (!granted) {
      Alert.alert(text.notificationsBlockedTitle, text.notificationsBlockedBody);
      await updateSettings({ notificationsEnabled: false });
      return;
    }
    await updateSettings({ notificationsEnabled: true });
  }

  async function onSearchCity() {
    setSearching(true);
    try {
      setCities(await searchCities(cityQuery));
    } finally {
      setSearching(false);
    }
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { textAlign: rtl ? 'right' : 'left' }]}>{text.settings}</Text>

        <Section title={text.language}>
          <View style={[styles.segment, { flexDirection: row }]}>
            <Segment
              label={text.english}
              active={language === 'en'}
              onPress={() => void updateSettings({ language: 'en' })}
            />
            <Segment
              label={text.arabic}
              active={language === 'ar'}
              onPress={() => void updateSettings({ language: 'ar' })}
            />
          </View>
        </Section>

        <Section title={text.location}>
          <Text style={[styles.body, { textAlign: rtl ? 'right' : 'left' }]}>
            {location ? location.label : locationStatus === 'loading' ? text.findingLocation : text.locationNeeded}
          </Text>
          <Text style={[styles.caption, { textAlign: rtl ? 'right' : 'left' }]}>
            {settings.useGps ? text.gpsLocation : text.chosenLocation}
          </Text>
          <View style={styles.presets}>
            {PRESET_CITIES.map((city) => (
              <Pressable
                key={city.id}
                testID={`preset-${city.id}`}
                style={styles.offset}
                onPress={() => void choosePlace({ lat: city.lat, lng: city.lng, label: city.label })}>
                <Text style={styles.offsetText}>{city.label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            testID="use-gps"
            style={[styles.secondaryButton, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]}
            onPress={() => void refreshGps()}>
            <Ionicons name="navigate" size={16} color={colors.green} />
            <Text style={styles.secondaryButtonText}>{text.clearCity}</Text>
          </Pressable>
          <View style={[styles.searchRow, { flexDirection: row }]}>
            <TextInput
              testID="city-search"
              value={cityQuery}
              onChangeText={setCityQuery}
              placeholder={text.searchCity}
              placeholderTextColor={colors.muted}
              style={[styles.input, { textAlign: rtl ? 'right' : 'left' }]}
              onSubmitEditing={() => void onSearchCity()}
            />
            <Pressable testID="city-search-button" style={styles.searchButton} onPress={() => void onSearchCity()}>
              <Text style={styles.searchButtonText}>{searching ? '…' : text.search}</Text>
            </Pressable>
          </View>
          {cities.length === 0 && cityQuery.trim().length > 1 && !searching ? (
            <Text style={styles.caption}>{text.noCity}</Text>
          ) : null}
          {cities.map((city) => (
            <Pressable
              key={city.id}
              testID={`city-${city.id}`}
              style={styles.cityRow}
              onPress={() => {
                void choosePlace({ lat: city.lat, lng: city.lng, label: city.label });
                setCities([]);
                setCityQuery('');
              }}>
              <Text style={[styles.cityLabel, { textAlign: rtl ? 'right' : 'left' }]}>{city.label}</Text>
            </Pressable>
          ))}
        </Section>

        <Section title={text.calculationMethod}>
          {CALCULATION_METHODS.map((method) => {
            const selected = settings.calculationMethod === method;
            return (
              <Pressable
                key={method}
                testID={`method-${method}`}
                onPress={() => void updateSettings({ calculationMethod: method })}
                style={[styles.choice, { flexDirection: row }, selected && styles.choiceSelected]}>
                <Text style={[styles.choiceText, { textAlign: rtl ? 'right' : 'left' }, selected && styles.choiceTextSelected]}>
                  {text.methods[method]}
                </Text>
                {selected ? <Ionicons name="checkmark-circle" size={18} color={colors.green} /> : null}
              </Pressable>
            );
          })}
        </Section>

        <Section title={text.asrMethod}>
          <View style={[styles.segment, { flexDirection: row }]}>
            <Segment
              label={text.shafi}
              active={settings.madhab === 'shafi'}
              onPress={() => void updateSettings({ madhab: 'shafi' })}
            />
            <Segment
              label={text.hanafi}
              active={settings.madhab === 'hanafi'}
              onPress={() => void updateSettings({ madhab: 'hanafi' })}
            />
          </View>
          <Text style={[styles.body, { textAlign: rtl ? 'right' : 'left' }]}>
            {settings.madhab === 'hanafi' ? text.hanafiDetail : text.shafiDetail}
          </Text>
        </Section>

        <Section title={text.notifications}>
          <View style={[styles.switchRow, { flexDirection: row }]}>
            <Text style={styles.choiceText}>{text.reminder}</Text>
            <Switch
              testID="notifications-toggle"
              value={settings.notificationsEnabled}
              onValueChange={(value) => void onNotificationToggle(value)}
              trackColor={{ true: colors.greenMid, false: colors.line }}
              thumbColor={colors.white}
            />
          </View>
          <Text style={[styles.body, { textAlign: rtl ? 'right' : 'left' }]}>{text.notificationsNote}</Text>
          {Platform.OS === 'web' ? (
            <Text style={[styles.caption, { textAlign: rtl ? 'right' : 'left' }]}>{text.notificationsWeb}</Text>
          ) : null}
          {settings.notificationsEnabled ? (
            <>
              <View style={[styles.offsets, { flexDirection: row }]}>
                {OFFSETS.map((minutes) => {
                  const active = settings.notifyMinutesBefore === minutes;
                  return (
                    <Pressable
                      key={minutes}
                      onPress={() => void updateSettings({ notifyMinutesBefore: minutes })}
                      style={[styles.offset, active && styles.offsetActive]}>
                      <Text style={[styles.offsetText, active && styles.offsetTextActive]}>
                        {minutes === 0 ? text.atPrayerTime : text.minutesBefore(minutes)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {PRAYER_ORDER.map((prayer) => (
                <PrayerSwitch
                  key={prayer}
                  name={text.prayers[prayer]}
                  value={settings.prayerNotifications[prayer]}
                  rtl={rtl}
                  onChange={(value) =>
                    void updateSettings({
                      prayerNotifications: { ...settings.prayerNotifications, [prayer]: value },
                    })
                  }
                />
              ))}
            </>
          ) : null}
        </Section>
      </ScrollView>
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Segment({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.segmentItem, active && styles.segmentActive]}>
      <Text style={[styles.segmentText, active && styles.segmentTextActive]} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </Pressable>
  );
}

function PrayerSwitch({
  name,
  value,
  onChange,
  rtl,
}: {
  name: string;
  value: boolean;
  onChange: (value: boolean) => void;
  rtl: boolean;
}) {
  return (
    <View style={[styles.switchRow, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      <Text style={styles.choiceText}>{name}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.greenMid, false: colors.line }}
        thumbColor={colors.white}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 36,
    gap: 14,
  },
  title: {
    fontFamily: serif,
    fontSize: 32,
    color: colors.ink,
    marginBottom: 4,
  },
  section: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 10,
  },
  sectionTitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  segment: {
    backgroundColor: colors.cream,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    borderRadius: 11,
    paddingVertical: 10,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: colors.green,
  },
  segmentText: {
    color: colors.ink,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: colors.white,
  },
  body: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    color: colors.muted,
    fontSize: 13,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  secondaryButtonText: {
    color: colors.green,
    fontWeight: '700',
  },
  searchRow: {
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: colors.cream,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.ink,
  },
  searchButton: {
    backgroundColor: colors.green,
    borderRadius: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    color: colors.white,
    fontWeight: '700',
  },
  cityRow: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  cityLabel: {
    color: colors.ink,
    fontSize: 14,
  },
  choice: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  choiceSelected: {},
  choiceText: {
    flex: 1,
    minWidth: 0,
    color: colors.ink,
    fontSize: 15,
  },
  choiceTextSelected: {
    fontWeight: '700',
  },
  switchRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  offsets: {
    flexWrap: 'wrap',
    gap: 8,
  },
  offset: {
    borderRadius: 999,
    backgroundColor: colors.cream,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  offsetActive: {
    backgroundColor: colors.goldSoft,
  },
  offsetText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  offsetTextActive: {
    color: colors.greenDark,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
