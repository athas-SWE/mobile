import type { CompletionRecord } from '@/domain/prayers';
import type { AppSettings } from '@/domain/settings';

export interface FavoriteMosque {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  savedAt: string;
}

export interface Repository {
  loadSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
  loadCompletions(): Promise<CompletionRecord[]>;
  upsertCompletion(record: CompletionRecord): Promise<void>;
  loadFavorites(): Promise<FavoriteMosque[]>;
  saveFavorite(mosque: FavoriteMosque): Promise<void>;
  removeFavorite(id: string): Promise<void>;
}
