import type { CalculationMethodId, MadhabId, PrayerName } from './prayers';
import type { Language } from '@/i18n/strings';

export interface GeoPoint {
  lat: number;
  lng: number;
  label: string;
}

export interface AppSettings {
  calculationMethod: CalculationMethodId;
  madhab: MadhabId;
  language: Language;
  notificationsEnabled: boolean;
  prayerNotifications: Record<PrayerName, boolean>;
  notifyMinutesBefore: number;
  useGps: boolean;
  manualLocation: GeoPoint | null;
  lastLocation: GeoPoint | null;
  deviceId: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  calculationMethod: 'MuslimWorldLeague',
  madhab: 'shafi',
  language: 'en',
  notificationsEnabled: false,
  prayerNotifications: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  notifyMinutesBefore: 0,
  useGps: true,
  manualLocation: null,
  lastLocation: null,
  deviceId: '',
};

export function createDeviceId(): string {
  const cryptoRef = globalThis.crypto;
  if (cryptoRef?.randomUUID) return cryptoRef.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function normalizeSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    prayerNotifications: {
      ...DEFAULT_SETTINGS.prayerNotifications,
      ...raw?.prayerNotifications,
    },
    deviceId: raw?.deviceId || createDeviceId(),
  };
}
