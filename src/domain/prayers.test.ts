import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  addDays,
  boundariesForDay,
  computeDayPrayers,
  countdownParts,
  dateKey,
  displayStatus,
  formatClock,
  mergeRecords,
  monthStats,
  previousBoundary,
  resolveNextPrayer,
  statusForPrayer,
  type CompletionRecord,
  type DayPrayers,
} from './prayers';

function at(hours: number, minutes: number, day = 15): Date {
  return new Date(2026, 10, day, hours, minutes, 0, 0);
}

function day(times: Array<[DayPrayers['prayers'][number]['name'], Date]>, key: string): DayPrayers {
  return {
    dateKey: key,
    prayers: times.map(([name, time]) => ({ name, time })),
  };
}

describe('prayer status', () => {
  const fajr = at(5, 0);
  const dhuhr = at(12, 15);
  const asr = at(15, 45);

  it('is upcoming before the adhan', () => {
    assert.equal(
      statusForPrayer({ prayerTime: fajr, nextBoundary: dhuhr, now: at(4, 30), completed: false }),
      'upcoming',
    );
  });

  it('is pending once the time has entered and the next prayer has not', () => {
    assert.equal(
      statusForPrayer({ prayerTime: dhuhr, nextBoundary: asr, now: at(13, 0), completed: false }),
      'pending',
    );
  });

  it('is missed after the next prayer begins', () => {
    assert.equal(
      statusForPrayer({ prayerTime: fajr, nextBoundary: dhuhr, now: at(12, 16), completed: false }),
      'missed',
    );
  });

  it('stays completed even after the window closes', () => {
    assert.equal(
      statusForPrayer({ prayerTime: fajr, nextBoundary: dhuhr, now: at(18, 0), completed: true }),
      'completed',
    );
  });

  it('treats a past day without a record as missed', () => {
    assert.equal(
      displayStatus({
        date: '2026-11-14',
        today: '2026-11-15',
        prayerTime: fajr,
        nextBoundary: dhuhr,
        now: at(13, 0),
        completed: false,
      }),
      'missed',
    );
  });
});

describe('next prayer across midnight', () => {
  const today = day(
    [
      ['fajr', at(5, 10)],
      ['dhuhr', at(12, 0)],
      ['asr', at(15, 0)],
      ['maghrib', at(17, 40)],
      ['isha', at(19, 10)],
    ],
    '2026-11-15',
  );
  const tomorrowFajr = at(5, 11, 16);
  const yesterdayIsha = at(19, 9, 14);

  it('rolls to tomorrow fajr after isha', () => {
    const next = resolveNextPrayer(today, tomorrowFajr, at(21, 0));
    assert.equal(next.name, 'fajr');
    assert.equal(next.time.getDate(), 16);
  });

  it('uses today isha as the start of the overnight interval', () => {
    const next = resolveNextPrayer(today, tomorrowFajr, at(21, 0));
    const previous = previousBoundary(today, yesterdayIsha, next);
    assert.equal(previous.getTime(), today.prayers[4].time.getTime());
  });

  it('uses yesterday isha before today fajr', () => {
    const next = resolveNextPrayer(today, tomorrowFajr, at(2, 0));
    assert.equal(next.time.getTime(), today.prayers[0].time.getTime());
    const previous = previousBoundary(today, yesterdayIsha, next);
    assert.equal(previous.getTime(), yesterdayIsha.getTime());
  });

  it('does not let the countdown go negative', () => {
    const parts = countdownParts(at(5, 0), at(6, 15));
    assert.equal(parts.totalSeconds, 0);
    assert.equal(formatClock(parts), '00:00:00');
  });

  it('formats hours, minutes, and seconds', () => {
    const parts = countdownParts(at(5, 10), at(2, 30));
    assert.equal(formatClock(parts), '02:40:00');
  });
});

describe('month statistics', () => {
  it('counts only days that have started and ignores future prayers', () => {
    const now = new Date(2026, 10, 2, 12, 0, 0, 0);
    const done = new Set(['2026-11-01:fajr', '2026-11-01:dhuhr', '2026-11-02:fajr']);
    const stats = monthStats(2026, 10, now, (date, prayer) => done.has(`${date}:${prayer}`));
    assert.equal(stats.expected, 10);
    assert.equal(stats.completed, 3);
    assert.equal(stats.remaining, 7);
    assert.equal(stats.percent, 30);
  });
});

describe('sync merge', () => {
  const base = (updatedAt: string, status: 'completed' | 'cleared', synced: boolean): CompletionRecord => ({
    date: '2026-11-15',
    prayer: 'fajr',
    status,
    completedAt: status === 'completed' ? updatedAt : null,
    updatedAt,
    synced,
  });

  it('keeps the newer local undo over an older server completion', () => {
    const merged = mergeRecords(
      [base('2026-11-15T06:00:00.000Z', 'cleared', false)],
      [base('2026-11-15T05:00:00.000Z', 'completed', true)],
    );
    assert.equal(merged[0]?.status, 'cleared');
    assert.equal(merged[0]?.synced, false);
  });

  it('accepts a newer server record and marks it synced', () => {
    const merged = mergeRecords(
      [base('2026-11-15T05:00:00.000Z', 'completed', true)],
      [base('2026-11-15T07:00:00.000Z', 'cleared', true)],
    );
    assert.equal(merged[0]?.status, 'cleared');
    assert.equal(merged[0]?.synced, true);
  });
});

describe('adhan calculation', () => {
  const date = new Date(2026, 5, 21);

  it('places the five prayers in order', () => {
    const dayPrayers = computeDayPrayers(40.7128, -74.006, date, 'NorthAmerica', 'shafi');
    const stamps = dayPrayers.prayers.map((prayer) => prayer.time.getTime());
    assert.deepEqual(stamps, [...stamps].sort((a, b) => a - b));
    assert.equal(dayPrayers.dateKey, dateKey(date));
  });

  it('calculates Hanafi Asr later than Shafi Asr', () => {
    const shafi = computeDayPrayers(40.7128, -74.006, date, 'NorthAmerica', 'shafi');
    const hanafi = computeDayPrayers(40.7128, -74.006, date, 'NorthAmerica', 'hanafi');
    const asr = (value: typeof shafi) => value.prayers.find((prayer) => prayer.name === 'asr')!.time;
    assert.ok(asr(hanafi).getTime() > asr(shafi).getTime());
  });

  it('changes times when the location changes', () => {
    const makkah = computeDayPrayers(21.4225, 39.8262, date, 'UmmAlQura', 'shafi');
    const jakarta = computeDayPrayers(-6.2088, 106.8456, date, 'Singapore', 'shafi');
    assert.notEqual(makkah.prayers[0].time.getTime(), jakarta.prayers[0].time.getTime());
  });
});

describe('calendar boundaries', () => {
  it('closes isha at the next fajr', () => {
    const today = computeDayPrayers(21.4225, 39.8262, new Date(2026, 10, 15), 'UmmAlQura', 'shafi');
    const tomorrow = computeDayPrayers(21.4225, 39.8262, addDays(new Date(2026, 10, 15), 1), 'UmmAlQura', 'shafi');
    const boundaries = boundariesForDay(today, tomorrow.prayers[0].time);
    assert.ok(boundaries.isha.getTime() > today.prayers[4].time.getTime());
    assert.equal(boundaries.isha.getDate(), 16);
  });
});
