import * as Location from 'expo-location';

import type { GeoPoint } from '@/domain/settings';
import { API_URL } from './config';

export async function readDeviceLocation(): Promise<GeoPoint | null> {
  const permission = await withTimeout(Location.requestForegroundPermissionsAsync(), 8000);
  if (!permission || permission.status !== 'granted') return null;

  const position = await withTimeout(
    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }),
    8000,
  );
  if (!position) return null;
  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  const label = await reverseLabel(lat, lng);
  return { lat, lng, label };
}

export async function reverseLabel(lat: number, lng: number): Promise<string> {
  try {
    const response = await fetch(`${API_URL}/v1/geocode/reverse?lat=${lat}&lng=${lng}`);
    if (response.ok) {
      const body = (await response.json()) as { label?: string };
      if (body.label) return body.label;
    }
  } catch {
    // The phone can still name the place without the API.
  }

  try {
    const places = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    const place = places[0];
    if (place) {
      const label = [place.city || place.district || place.subregion, place.country]
        .filter(Boolean)
        .join(', ');
      if (label) return label;
    }
  } catch {
    // Coordinates remain a usable label.
  }

  return `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}

export interface PlaceSuggestion {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

export async function searchCities(query: string): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const response = await fetch(`${API_URL}/v1/geocode?q=${encodeURIComponent(trimmed)}`);
    if (response.ok) {
      const body = (await response.json()) as { places?: PlaceSuggestion[] };
      if (body.places) return body.places;
    }
  } catch {
    // Fall through to a direct lookup when the API is offline.
  }

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=jsonv2&limit=5`,
      { headers: { Accept: 'application/json' } },
    );
    if (!response.ok) return [];
    const body = (await response.json()) as Array<{ place_id: number; display_name: string; lat: string; lon: string }>;
    return body.map((place) => ({
      id: String(place.place_id),
      label: place.display_name,
      lat: Number(place.lat),
      lng: Number(place.lon),
    }));
  } catch {
    return [];
  }
}
