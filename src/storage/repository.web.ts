import { openMemoryRepository } from './memory';

export type { FavoriteMosque, Repository } from './types';

/** Web keeps prayer records in local storage. SQLite is used on iOS and Android. */
export async function openRepository() {
  return openMemoryRepository();
}
