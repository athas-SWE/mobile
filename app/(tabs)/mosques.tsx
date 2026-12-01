import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MosqueMap } from '@/components/MosqueMap';
import { appleMapsDirections, googleMapsDirections, googleMapsPlace, haversineMeters } from '@/domain/prayers';
import { formatDistance } from '@/domain/format';
import { findMosques, type Mosque, type MosqueSearch } from '@/services/mosques';
import { useLocale, usePrayer } from '@/state/PrayerContext';
import { colors, serif } from '@/theme';

export default function MosquesScreen() {
  const insets = useSafeAreaInsets();
  const { text, rtl, row, language } = useLocale();
  const { location, favorites, toggleFavorite, refreshGps, locationStatus } = usePrayer();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'nearby' | 'saved'>('nearby');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<MosqueSearch | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const savedMosques: Mosque[] = favorites.map((mosque) => ({
    id: mosque.id,
    name: mosque.name,
    address: mosque.address,
    lat: mosque.lat,
    lng: mosque.lng,
    distanceMeters: location ? haversineMeters(location.lat, location.lng, mosque.lat, mosque.lng) : 0,
  }));

  async function load(search: string) {
    if (!location && !search.trim()) {
      setError(text.mosqueHint);
      return;
    }
    const origin = location ?? { lat: 21.4225, lng: 39.8262, label: 'Makkah' };
    setLoading(true);
    setError('');
    try {
      const next = await findMosques(origin.lat, origin.lng, search);
      setResult(next);
      setSelectedId(next.mosques[0]?.id ?? null);
      setMode('nearby');
      if (next.mosques.length === 0) setError(text.noMosques);
    } catch {
      setError(text.noMosques);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (location) void load('');
    // Load once when a location becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location?.lat, location?.lng]);

  const list = mode === 'saved' ? savedMosques : result?.mosques ?? [];
  const center = result?.center ?? (location ? { lat: location.lat, lng: location.lng } : { lat: 21.4225, lng: 39.8262 });
  const showApple = Platform.OS !== 'android';

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.page, { paddingTop: insets.top + 8 }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={[styles.title, { textAlign: rtl ? 'right' : 'left' }]}>{text.mosques}</Text>
        <View style={[styles.searchRow, { flexDirection: row }]}>
          <TextInput
            testID="mosque-search"
            value={query}
            onChangeText={setQuery}
            placeholder={text.searchPlaceholder}
            placeholderTextColor={colors.muted}
            style={[styles.input, { textAlign: rtl ? 'right' : 'left' }]}
            onSubmitEditing={() => void load(query)}
            returnKeyType="search"
          />
          <Pressable testID="mosque-search-button" style={styles.searchButton} onPress={() => void load(query)}>
            <Text style={styles.searchButtonText} numberOfLines={1}>
              {text.search}
            </Text>
          </Pressable>
        </View>
        <View style={[styles.filters, { flexDirection: row }]}>
          <Filter
            label={text.nearMe}
            active={mode === 'nearby'}
            onPress={() => {
              setMode('nearby');
              void refreshGps().then(() => load(''));
            }}
          />
          <Filter label={text.favourites} active={mode === 'saved'} onPress={() => setMode('saved')} />
        </View>
      </View>

        <View style={styles.map}>
          <MosqueMap center={center} mosques={list} selectedId={selectedId} onSelect={setSelectedId} />
          {loading ? (
            <View style={styles.mapLoading}>
              <ActivityIndicator color={colors.green} />
            </View>
          ) : null}
        </View>
        {locationStatus === 'denied' && !location ? <Text style={styles.hint}>{text.mosqueHint}</Text> : null}
        {error && mode === 'nearby' ? <Text style={styles.hint}>{error}</Text> : null}
        {list.map((mosque) => {
          const saved = favorites.some((item) => item.id === mosque.id);
          const selected = mosque.id === selectedId;
          return (
            <View key={mosque.id} style={[styles.card, selected && styles.cardSelected]}>
              <View style={[styles.cardTop, { flexDirection: row }]}>
                <View style={styles.pin}>
                  <Ionicons name="business" size={18} color={colors.white} />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={[styles.name, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={2}>
                    {mosque.name}
                  </Text>
                  <Text style={[styles.address, { textAlign: rtl ? 'right' : 'left' }]} numberOfLines={2}>
                    {mosque.address}
                  </Text>
                  {location ? (
                    <Text style={[styles.distance, { textAlign: rtl ? 'right' : 'left' }]}>
                      {formatDistance(mosque.distanceMeters, language)}
                    </Text>
                  ) : null}
                </View>
                <Pressable
                  testID={`favorite-${mosque.id}`}
                  onPress={() =>
                    void toggleFavorite({
                      id: mosque.id,
                      name: mosque.name,
                      address: mosque.address,
                      lat: mosque.lat,
                      lng: mosque.lng,
                      savedAt: new Date().toISOString(),
                    })
                  }
                  hitSlop={8}>
                  <Ionicons name={saved ? 'heart' : 'heart-outline'} size={22} color={saved ? colors.missed : colors.muted} />
                </Pressable>
              </View>
              <Pressable onPress={() => setSelectedId(mosque.id)} style={styles.viewMap}>
                <Text style={styles.viewMapText}>{text.viewOnMap}</Text>
              </Pressable>
              <View style={[styles.navRow, { flexDirection: row }]}>
                <NavButton
                  primary
                  label={text.googleMaps}
                  action={text.navigate}
                  onPress={() => void Linking.openURL(googleMapsDirections(mosque.lat, mosque.lng))}
                />
                {showApple ? (
                  <NavButton
                    label={text.appleMaps}
                    action={text.navigate}
                    onPress={() => void Linking.openURL(appleMapsDirections(mosque.lat, mosque.lng))}
                  />
                ) : (
                  <NavButton
                    label={text.viewOnMap}
                    action={text.googleMaps}
                    onPress={() => void Linking.openURL(googleMapsPlace(mosque.lat, mosque.lng))}
                  />
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function Filter({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.filter, active && styles.filterActive]}>
      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
    </Pressable>
  );
}

function NavButton({
  label,
  action,
  onPress,
  primary,
}: {
  label: string;
  action: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.nav, primary && styles.navPrimary]}>
      <Text style={[styles.navLabel, primary && styles.navLabelPrimary]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.navAction, primary && styles.navActionPrimary]} numberOfLines={1}>
        {action}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  header: {
    gap: 10,
  },
  title: {
    fontFamily: serif,
    fontSize: 32,
    color: colors.ink,
  },
  searchRow: {
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontSize: 15,
  },
  searchButton: {
    backgroundColor: colors.green,
    borderRadius: 14,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  searchButtonText: {
    color: colors.white,
    fontWeight: '700',
  },
  filters: {
    gap: 8,
  },
  filter: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
  },
  filterActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  filterText: {
    color: colors.ink,
    fontWeight: '600',
    fontSize: 13,
  },
  filterTextActive: {
    color: colors.white,
  },
  sourceNote: {
    color: colors.muted,
    fontSize: 12,
  },
  page: {
    paddingHorizontal: 18,
    paddingBottom: 32,
    gap: 12,
  },
  map: {
    height: 220,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.greenSoft,
  },
  mapLoading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(244,240,232,0.45)',
  },
  list: {
    padding: 18,
    gap: 12,
    paddingBottom: 28,
  },
  hint: {
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 10,
  },
  cardSelected: {
    borderColor: colors.green,
  },
  cardTop: {
    gap: 10,
    alignItems: 'flex-start',
  },
  pin: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    fontFamily: serif,
    fontSize: 18,
    color: colors.ink,
  },
  address: {
    color: colors.muted,
    fontSize: 13,
  },
  distance: {
    color: colors.green,
    fontWeight: '700',
    fontSize: 13,
    marginTop: 2,
  },
  viewMap: {
    alignSelf: 'flex-start',
  },
  viewMapText: {
    color: colors.green,
    fontWeight: '700',
    fontSize: 13,
  },
  navRow: {
    gap: 8,
  },
  nav: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  navPrimary: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  navLabel: {
    color: colors.ink,
    fontWeight: '700',
    fontSize: 13,
  },
  navLabelPrimary: {
    color: colors.white,
  },
  navAction: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  navActionPrimary: {
    color: colors.goldSoft,
  },
});
