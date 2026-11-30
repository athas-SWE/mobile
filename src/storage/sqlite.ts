import * as SQLite from 'expo-sqlite';

import type { CompletionRecord } from '@/domain/prayers';
import { normalizeSettings, type AppSettings } from '@/domain/settings';
import type { Repository } from './types';

export async function openSqliteRepository(): Promise<Repository> {
  const db = await SQLite.openDatabaseAsync('noor.db');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS completions (
      date TEXT NOT NULL,
      prayer TEXT NOT NULL,
      status TEXT NOT NULL,
      completed_at TEXT,
      updated_at TEXT NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (date, prayer)
    );
    CREATE TABLE IF NOT EXISTS favorites (
      place_id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      address TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      saved_at TEXT NOT NULL
    );
  `);

  return {
    async loadSettings() {
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [
        'settings',
      ]);
      if (!row) return normalizeSettings(null);
      return normalizeSettings(JSON.parse(row.value) as Partial<AppSettings>);
    },
    async saveSettings(settings) {
      await db.runAsync(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        ['settings', JSON.stringify(settings)],
      );
    },
    async loadCompletions() {
      const rows = await db.getAllAsync<{
        date: string;
        prayer: CompletionRecord['prayer'];
        status: CompletionRecord['status'];
        completed_at: string | null;
        updated_at: string;
        synced: number;
      }>('SELECT date, prayer, status, completed_at, updated_at, synced FROM completions');
      return rows.map((row) => ({
        date: row.date,
        prayer: row.prayer,
        status: row.status,
        completedAt: row.completed_at,
        updatedAt: row.updated_at,
        synced: row.synced === 1,
      }));
    },
    async upsertCompletion(record) {
      await db.runAsync(
        `INSERT INTO completions (date, prayer, status, completed_at, updated_at, synced)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(date, prayer) DO UPDATE SET
           status = excluded.status,
           completed_at = excluded.completed_at,
           updated_at = excluded.updated_at,
           synced = excluded.synced`,
        [record.date, record.prayer, record.status, record.completedAt, record.updatedAt, record.synced ? 1 : 0],
      );
    },
    async loadFavorites() {
      const rows = await db.getAllAsync<{
        place_id: string;
        name: string;
        address: string;
        lat: number;
        lng: number;
        saved_at: string;
      }>('SELECT place_id, name, address, lat, lng, saved_at FROM favorites ORDER BY saved_at DESC');
      return rows.map((row) => ({
        id: row.place_id,
        name: row.name,
        address: row.address,
        lat: row.lat,
        lng: row.lng,
        savedAt: row.saved_at,
      }));
    },
    async saveFavorite(mosque) {
      await db.runAsync(
        `INSERT INTO favorites (place_id, name, address, lat, lng, saved_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(place_id) DO UPDATE SET
           name = excluded.name,
           address = excluded.address,
           lat = excluded.lat,
           lng = excluded.lng,
           saved_at = excluded.saved_at`,
        [mosque.id, mosque.name, mosque.address, mosque.lat, mosque.lng, mosque.savedAt],
      );
    },
    async removeFavorite(id) {
      await db.runAsync('DELETE FROM favorites WHERE place_id = ?', [id]);
    },
  };
}
