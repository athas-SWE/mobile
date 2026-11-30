import { Platform } from 'react-native';

import type { CompletionRecord } from '@/domain/prayers';
import { API_URL } from './config';

export async function synchronizeCompletions(
  deviceId: string,
  records: CompletionRecord[],
): Promise<CompletionRecord[] | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const registered = await fetch(`${API_URL}/v1/devices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, platform: Platform.OS }),
      signal: controller.signal,
    });
    if (!registered.ok) return null;

    const unsynced = records.filter((record) => !record.synced);
    if (unsynced.length > 0) {
      const pushed = await fetch(`${API_URL}/v1/completions`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, records: unsynced }),
        signal: controller.signal,
      });
      if (!pushed.ok) return null;
    }

    const today = new Date();
    const from = shiftDate(today, -120);
    const to = shiftDate(today, 2);
    const pulled = await fetch(
      `${API_URL}/v1/completions?deviceId=${encodeURIComponent(deviceId)}&from=${from}&to=${to}`,
      { signal: controller.signal },
    );
    if (!pulled.ok) return null;
    const body = (await pulled.json()) as { records?: CompletionRecord[] };
    return body.records ?? [];
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function shiftDate(date: Date, days: number): string {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  const year = next.getFullYear();
  const month = String(next.getMonth() + 1).padStart(2, '0');
  const day = String(next.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
