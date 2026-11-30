import { openMemoryRepository } from './memory';
import { openSqliteRepository } from './sqlite';

export type { FavoriteMosque, Repository } from './types';

export async function openRepository() {
  try {
    return await openSqliteRepository();
  } catch (error) {
    console.warn('SQLite is unavailable. Prayer records will use local storage.', error);
    return openMemoryRepository();
  }
}
