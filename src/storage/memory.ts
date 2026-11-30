import { Platform } from 'react-native';

import type { CompletionRecord } from '@/domain/prayers';
import { normalizeSettings, type AppSettings } from '@/domain/settings';
import type { FavoriteMosque, Repository } from './types';

interface MemoryShape {
  settings: AppSettings | null;
  completions: CompletionRecord[];
  favorites: FavoriteMosque[];
}

const MEMORY_KEY = 'noor-store-v1';

export function openMemoryRepository(): Repository {
  const read = (): MemoryShape => {
    const empty: MemoryShape = { settings: null, completions: [], favorites: [] };
    if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return empty;
    try {
      const raw = localStorage.getItem(MEMORY_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw) as MemoryShape;
      return {
        settings: parsed.settings ?? null,
        completions: parsed.completions ?? [],
        favorites: parsed.favorites ?? [],
      };
    } catch {
      return empty;
    }
  };

  const write = (shape: MemoryShape) => {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(shape));
    }
  };

  return {
    async loadSettings() {
      return normalizeSettings(read().settings);
    },
    async saveSettings(settings) {
      const current = read();
      current.settings = settings;
      write(current);
    },
    async loadCompletions() {
      return read().completions;
    },
    async upsertCompletion(record) {
      const current = read();
      const index = current.completions.findIndex(
        (item) => item.date === record.date && item.prayer === record.prayer,
      );
      if (index >= 0) current.completions[index] = record;
      else current.completions.push(record);
      write(current);
    },
    async loadFavorites() {
      return read().favorites;
    },
    async saveFavorite(mosque) {
      const current = read();
      current.favorites = [mosque, ...current.favorites.filter((item) => item.id !== mosque.id)];
      write(current);
    },
    async removeFavorite(id) {
      const current = read();
      current.favorites = current.favorites.filter((item) => item.id !== id);
      write(current);
    },
  };
}
