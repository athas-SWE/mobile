import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import {
  addDays,
  computeDayPrayers,
  dateKey,
  mergeRecords,
  parseDateKey,
  recordKey,
  type CompletionRecord,
  type DayPrayers,
  type PrayerName,
} from '@/domain/prayers';
import { normalizeSettings, type AppSettings, type GeoPoint } from '@/domain/settings';
import { copy, type Language } from '@/i18n/strings';
import { readDeviceLocation } from '@/services/location';
import { schedulePrayerNotifications } from '@/services/notifications';
import { synchronizeCompletions } from '@/services/sync';
import { openRepository, type FavoriteMosque, type Repository } from '@/storage/repository';

type SyncStatus = 'idle' | 'syncing' | 'offline' | 'synced';
type LocationStatus = 'loading' | 'ready' | 'denied';

interface PrayerState {
  ready: boolean;
  now: Date;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  location: GeoPoint | null;
  locationStatus: LocationStatus;
  refreshGps: () => Promise<void>;
  choosePlace: (place: GeoPoint) => Promise<void>;
  completions: Record<string, CompletionRecord>;
  markCompleted: (date: string, prayer: PrayerName) => Promise<void>;
  undoCompletion: (date: string, prayer: PrayerName) => Promise<void>;
  favorites: FavoriteMosque[];
  toggleFavorite: (mosque: FavoriteMosque) => Promise<void>;
  syncStatus: SyncStatus;
  todayTimes: DayPrayers | null;
  tomorrowTimes: DayPrayers | null;
  yesterdayTimes: DayPrayers | null;
}

const PrayerContext = createContext<PrayerState | null>(null);

export function PrayerProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [settings, setSettings] = useState<AppSettings>(normalizeSettings(null));
  const [completions, setCompletions] = useState<Record<string, CompletionRecord>>({});
  const [favorites, setFavorites] = useState<FavoriteMosque[]>([]);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('loading');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const repoRef = useRef<Repository | null>(null);
  const settingsRef = useRef(settings);
  const completionsRef = useRef(completions);
  const syncingRef = useRef(false);
  const syncAgainRef = useRef(false);
  settingsRef.current = settings;
  completionsRef.current = completions;

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const persistSettings = useCallback(async (next: AppSettings) => {
    settingsRef.current = next;
    setSettings(next);
    await repoRef.current?.saveSettings(next);
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      await persistSettings({ ...settingsRef.current, ...patch });
    },
    [persistSettings],
  );

  const applyMerged = useCallback(async (remote: CompletionRecord[]) => {
    const repo = repoRef.current;
    if (!repo) return;
    const merged = mergeRecords(Object.values(completionsRef.current), remote);
    for (const record of merged) {
      const previous = completionsRef.current[recordKey(record.date, record.prayer)];
      if (
        !previous ||
        previous.updatedAt !== record.updatedAt ||
        previous.status !== record.status ||
        previous.synced !== record.synced
      ) {
        await repo.upsertCompletion(record);
      }
    }
    const next = Object.fromEntries(merged.map((record) => [recordKey(record.date, record.prayer), record]));
    completionsRef.current = next;
    setCompletions(next);
  }, []);

  const syncNow = useCallback(async () => {
    const repo = repoRef.current;
    if (!repo) return;
    if (syncingRef.current) {
      syncAgainRef.current = true;
      return;
    }
    syncingRef.current = true;
    setSyncStatus('syncing');
    try {
      let passes = 0;
      let pending = false;
      do {
        syncAgainRef.current = false;
        const remote = await synchronizeCompletions(
          settingsRef.current.deviceId,
          Object.values(completionsRef.current),
        );
        if (!remote) {
          setSyncStatus('offline');
          return;
        }
        await applyMerged(remote);
        passes += 1;
        pending = Object.values(completionsRef.current).some((record) => !record.synced);
      } while ((syncAgainRef.current || pending) && passes < 2);
      setSyncStatus(pending ? 'offline' : 'synced');
    } finally {
      syncingRef.current = false;
    }
  }, [applyMerged]);

  const writeCompletion = useCallback(
    async (date: string, prayer: PrayerName, status: CompletionRecord['status']) => {
      const repo = repoRef.current;
      if (!repo) return;
      const record: CompletionRecord = {
        date,
        prayer,
        status,
        completedAt: status === 'completed' ? new Date().toISOString() : null,
        updatedAt: new Date().toISOString(),
        synced: false,
      };
      const next = { ...completionsRef.current, [recordKey(date, prayer)]: record };
      completionsRef.current = next;
      setCompletions(next);
      await repo.upsertCompletion(record);
      void syncNow();
    },
    [syncNow],
  );

  const markCompleted = useCallback(
    async (date: string, prayer: PrayerName) => writeCompletion(date, prayer, 'completed'),
    [writeCompletion],
  );

  const undoCompletion = useCallback(
    async (date: string, prayer: PrayerName) => writeCompletion(date, prayer, 'cleared'),
    [writeCompletion],
  );

  const refreshGps = useCallback(async () => {
    if (!settingsRef.current.lastLocation && !settingsRef.current.manualLocation) {
      setLocationStatus('loading');
    }
    const point = await readDeviceLocation();
    if (!point) {
      const hasPlace = Boolean(settingsRef.current.lastLocation || settingsRef.current.manualLocation);
      setLocationStatus(hasPlace ? 'ready' : 'denied');
      return;
    }
    await persistSettings({
      ...settingsRef.current,
      lastLocation: point,
      useGps: true,
      manualLocation: null,
    });
    setLocationStatus('ready');
  }, [persistSettings]);

  const choosePlace = useCallback(
    async (place: GeoPoint) => {
      await persistSettings({
        ...settingsRef.current,
        manualLocation: place,
        useGps: false,
      });
      setLocationStatus('ready');
    },
    [persistSettings],
  );

  const toggleFavorite = useCallback(async (mosque: FavoriteMosque) => {
    const repo = repoRef.current;
    if (!repo) return;
    const exists = favorites.some((item) => item.id === mosque.id);
    if (exists) {
      setFavorites((current) => current.filter((item) => item.id !== mosque.id));
      await repo.removeFavorite(mosque.id);
      return;
    }
    const saved = { ...mosque, savedAt: new Date().toISOString() };
    setFavorites((current) => [saved, ...current.filter((item) => item.id !== mosque.id)]);
    await repo.saveFavorite(saved);
  }, [favorites]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const repo = await openRepository();
        if (cancelled) return;
        repoRef.current = repo;
      const loadedSettings = await repo.loadSettings();
      await repo.saveSettings(loadedSettings);
      const loadedCompletions = await repo.loadCompletions();
        const loadedFavorites = await repo.loadFavorites();
        if (cancelled) return;
        settingsRef.current = loadedSettings;
        setSettings(loadedSettings);
        const mapped = Object.fromEntries(
          loadedCompletions.map((record) => [recordKey(record.date, record.prayer), record]),
        );
        completionsRef.current = mapped;
        setCompletions(mapped);
        setFavorites(loadedFavorites);
        setLocationStatus(loadedSettings.lastLocation || loadedSettings.manualLocation ? 'ready' : 'loading');
      } catch (error) {
        console.warn('Prayer records could not be opened.', error);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready || !settings.useGps) return;
    void refreshGps();
  }, [ready, settings.useGps, refreshGps]);

  useEffect(() => {
    if (!ready) return;
    void syncNow();
  }, [ready, syncNow]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = settings.language === 'ar' ? 'ar' : 'en';
  }, [settings.language]);

  const location = settings.useGps ? settings.lastLocation : settings.manualLocation ?? settings.lastLocation;
  const todayKey = dateKey(now);

  const todayTimes = useMemo(
    () =>
      location
        ? computeDayPrayers(
            location.lat,
            location.lng,
            parseDateKey(todayKey),
            settings.calculationMethod,
            settings.madhab,
          )
        : null,
    [location, todayKey, settings.calculationMethod, settings.madhab],
  );

  const tomorrowTimes = useMemo(() => {
    if (!location) return null;
    return computeDayPrayers(
      location.lat,
      location.lng,
      addDays(parseDateKey(todayKey), 1),
      settings.calculationMethod,
      settings.madhab,
    );
  }, [location, todayKey, settings.calculationMethod, settings.madhab]);

  const yesterdayTimes = useMemo(() => {
    if (!location) return null;
    return computeDayPrayers(
      location.lat,
      location.lng,
      addDays(parseDateKey(todayKey), -1),
      settings.calculationMethod,
      settings.madhab,
    );
  }, [location, todayKey, settings.calculationMethod, settings.madhab]);

  useEffect(() => {
    if (!ready || !todayTimes || !tomorrowTimes) return;
    void schedulePrayerNotifications({
      enabled: settings.notificationsEnabled,
      prayerNotifications: settings.prayerNotifications,
      minutesBefore: settings.notifyMinutesBefore,
      language: settings.language,
      days: [todayTimes, tomorrowTimes],
    });
  }, [
    ready,
    todayTimes,
    tomorrowTimes,
    settings.notificationsEnabled,
    settings.prayerNotifications,
    settings.notifyMinutesBefore,
    settings.language,
  ]);

  const value = useMemo<PrayerState>(
    () => ({
      ready,
      now,
      settings,
      updateSettings,
      location,
      locationStatus,
      refreshGps,
      choosePlace,
      completions,
      markCompleted,
      undoCompletion,
      favorites,
      toggleFavorite,
      syncStatus,
      todayTimes,
      tomorrowTimes,
      yesterdayTimes,
    }),
    [
      ready,
      now,
      settings,
      updateSettings,
      location,
      locationStatus,
      refreshGps,
      choosePlace,
      completions,
      markCompleted,
      undoCompletion,
      favorites,
      toggleFavorite,
      syncStatus,
      todayTimes,
      tomorrowTimes,
      yesterdayTimes,
    ],
  );

  return <PrayerContext.Provider value={value}>{children}</PrayerContext.Provider>;
}

export function usePrayer(): PrayerState {
  const value = useContext(PrayerContext);
  if (!value) throw new Error('usePrayer must be used within PrayerProvider');
  return value;
}

export function useLocale() {
  const { settings } = usePrayer();
  const rtl = settings.language === 'ar';
  return {
    language: settings.language as Language,
    text: copy[settings.language],
    rtl,
    row: rtl ? ('row-reverse' as const) : ('row' as const),
    textAlign: rtl ? ('right' as const) : ('left' as const),
  };
}
