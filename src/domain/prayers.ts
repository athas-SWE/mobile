import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';

export const PRAYER_ORDER = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export type PrayerName = (typeof PRAYER_ORDER)[number];

export type PrayerStatus = 'completed' | 'missed' | 'pending' | 'upcoming';

export type CalculationMethodId =
  | 'MuslimWorldLeague'
  | 'NorthAmerica'
  | 'Egyptian'
  | 'UmmAlQura'
  | 'Karachi'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'MoonsightingCommittee'
  | 'Turkey';

export type MadhabId = 'shafi' | 'hanafi';

export interface PrayerMoment {
  name: PrayerName;
  time: Date;
}

export interface DayPrayers {
  dateKey: string;
  prayers: PrayerMoment[];
}

export interface CompletionRecord {
  date: string;
  prayer: PrayerName;
  status: 'completed' | 'cleared';
  completedAt: string | null;
  updatedAt: string;
  synced: boolean;
}

export interface CountdownParts {
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
}

export const CALCULATION_METHODS: CalculationMethodId[] = [
  'MuslimWorldLeague',
  'NorthAmerica',
  'Egyptian',
  'UmmAlQura',
  'Karachi',
  'Dubai',
  'Kuwait',
  'Qatar',
  'Singapore',
  'MoonsightingCommittee',
  'Turkey',
];

export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function recordKey(date: string, prayer: PrayerName): string {
  return `${date}:${prayer}`;
}

export function isCompletedRecord(record: CompletionRecord | undefined): boolean {
  return record?.status === 'completed';
}

export function countdownParts(target: Date, now: Date): CountdownParts {
  const totalSeconds = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { hours, minutes, seconds, totalSeconds };
}

export function formatClock(parts: CountdownParts): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds)}`;
}

/** Share of the interval between the previous prayer and the next one. */
export function intervalProgress(previous: Date, next: Date, now: Date): number {
  const span = next.getTime() - previous.getTime();
  if (span <= 0) return 0;
  return Math.min(1, Math.max(0, (now.getTime() - previous.getTime()) / span));
}

/**
 * A prayer the user has confirmed is completed.
 * Before its time it is upcoming.
 * From its time until the next prayer it is pending — still in its window.
 * After the next prayer begins it is missed, until the user corrects it.
 */
export function statusForPrayer(args: {
  prayerTime: Date;
  nextBoundary: Date;
  now: Date;
  completed: boolean;
}): PrayerStatus {
  if (args.completed) return 'completed';
  if (args.now.getTime() < args.prayerTime.getTime()) return 'upcoming';
  if (args.now.getTime() < args.nextBoundary.getTime()) return 'pending';
  return 'missed';
}

export function displayStatus(args: {
  date: string;
  today: string;
  prayerTime: Date;
  nextBoundary: Date;
  now: Date;
  completed: boolean;
}): PrayerStatus {
  if (args.completed) return 'completed';
  if (args.date > args.today) return 'upcoming';
  if (args.date < args.today) return 'missed';
  return statusForPrayer(args);
}

export function resolveNextPrayer(today: DayPrayers, tomorrowFajr: Date, now: Date): PrayerMoment {
  for (const prayer of today.prayers) {
    if (prayer.time.getTime() > now.getTime()) return prayer;
  }
  return { name: 'fajr', time: tomorrowFajr };
}

export function previousBoundary(today: DayPrayers, yesterdayIsha: Date, next: PrayerMoment): Date {
  const todaysFajr = today.prayers[0]?.time;
  const nextIsLaterFajr =
    next.name === 'fajr' && todaysFajr != null && next.time.getTime() !== todaysFajr.getTime();
  if (nextIsLaterFajr) return today.prayers[4].time;

  const index = today.prayers.findIndex((prayer) => prayer.name === next.name);
  if (index <= 0) return yesterdayIsha;
  return today.prayers[index - 1].time;
}

export function boundariesForDay(day: DayPrayers, nextDayFajr: Date): Record<PrayerName, Date> {
  return {
    fajr: day.prayers[1].time,
    dhuhr: day.prayers[2].time,
    asr: day.prayers[3].time,
    maghrib: day.prayers[4].time,
    isha: nextDayFajr,
  };
}

export function dayCompletionCount(
  date: string,
  isCompleted: (date: string, prayer: PrayerName) => boolean,
): number {
  return PRAYER_ORDER.filter((prayer) => isCompleted(date, prayer)).length;
}

/**
 * Completed and remaining count only days that have started.
 * Future days in the month stay out of the percentage.
 */
export function monthStats(
  year: number,
  monthIndex: number,
  now: Date,
  isCompleted: (date: string, prayer: PrayerName) => boolean,
): { completed: number; remaining: number; percent: number; expected: number } {
  const today = dateKey(now);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  let completed = 0;
  let expected = 0;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = dateKey(new Date(year, monthIndex, day));
    if (key > today) continue;
    expected += PRAYER_ORDER.length;
    completed += dayCompletionCount(key, isCompleted);
  }

  const remaining = expected - completed;
  const percent = expected === 0 ? 0 : Math.round((completed / expected) * 100);
  return { completed, remaining, percent, expected };
}

export function mergeRecords(local: CompletionRecord[], remote: CompletionRecord[]): CompletionRecord[] {
  const map = new Map<string, CompletionRecord>();

  for (const record of local) {
    map.set(recordKey(record.date, record.prayer), record);
  }

  for (const record of remote) {
    const key = recordKey(record.date, record.prayer);
    const existing = map.get(key);
    if (!existing || record.updatedAt > existing.updatedAt) {
      map.set(key, { ...record, synced: true });
    } else if (record.updatedAt === existing.updatedAt) {
      map.set(key, { ...existing, synced: true });
    }
  }

  return [...map.values()];
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const earth = 6371000;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function googleMapsDirections(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}

export function appleMapsDirections(lat: number, lng: number): string {
  return `http://maps.apple.com/?daddr=${lat},${lng}&dirflg=d`;
}

export function googleMapsPlace(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

const METHOD_FACTORIES: Record<CalculationMethodId, () => CalculationParameters> = {
  MuslimWorldLeague: () => CalculationMethod.MuslimWorldLeague(),
  NorthAmerica: () => CalculationMethod.NorthAmerica(),
  Egyptian: () => CalculationMethod.Egyptian(),
  UmmAlQura: () => CalculationMethod.UmmAlQura(),
  Karachi: () => CalculationMethod.Karachi(),
  Dubai: () => CalculationMethod.Dubai(),
  Kuwait: () => CalculationMethod.Kuwait(),
  Qatar: () => CalculationMethod.Qatar(),
  Singapore: () => CalculationMethod.Singapore(),
  MoonsightingCommittee: () => CalculationMethod.MoonsightingCommittee(),
  Turkey: () => CalculationMethod.Turkey(),
};

function finiteDate(value: Date, fallback: Date): Date {
  return Number.isNaN(value.getTime()) ? fallback : value;
}

export function computeDayPrayers(
  latitude: number,
  longitude: number,
  date: Date,
  method: CalculationMethodId,
  madhab: MadhabId,
): DayPrayers {
  const coordinates = new Coordinates(latitude, longitude);
  const parameters = METHOD_FACTORIES[method]();
  parameters.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const times = new PrayerTimes(coordinates, date, parameters);
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);

  return {
    dateKey: dateKey(date),
    prayers: [
      { name: 'fajr', time: finiteDate(times.fajr, noon) },
      { name: 'dhuhr', time: finiteDate(times.dhuhr, noon) },
      { name: 'asr', time: finiteDate(times.asr, noon) },
      { name: 'maghrib', time: finiteDate(times.maghrib, noon) },
      { name: 'isha', time: finiteDate(times.isha, noon) },
    ],
  };
}
