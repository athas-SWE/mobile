import { haversineMeters } from '@/domain/prayers';
import { API_URL } from './config';

export interface Mosque {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  distanceMeters: number;
}

export interface MosqueSearch {
  source: 'google' | 'openstreetmap';
  center: { lat: number; lng: number; label: string };
  mosques: Mosque[];
}

export async function findMosques(lat: number, lng: number, query = ''): Promise<MosqueSearch> {
  try {
    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
    });
    if (query.trim()) params.set('q', query.trim());
    const response = await fetch(`${API_URL}/v1/mosques?${params.toString()}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (response.ok) {
      const body = (await response.json()) as MosqueSearch;
      if (body.mosques) return body;
    }
  } catch {
    // Search directly when the API is offline.
  }

  return searchOpenStreetMap(lat, lng, query);
}

async function searchOpenStreetMap(lat: number, lng: number, query: string): Promise<MosqueSearch> {
  let center = { lat, lng, label: query.trim() || 'Current location' };

  if (query.trim()) {
    const geo = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query.trim())}&format=jsonv2&limit=1`,
      { headers: { Accept: 'application/json' } },
    );
    if (geo.ok) {
      const places = (await geo.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (places[0]) {
        center = {
          lat: Number(places[0].lat),
          lng: Number(places[0].lon),
          label: places[0].display_name,
        };
      }
    }
  }

  const named = await nominatimMosques(center.lat, center.lng, lat, lng);
  if (named.length > 0) return { source: 'openstreetmap', center, mosques: named };

  const overpass = `
    [out:json][timeout:12];
    (
      node["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${center.lat},${center.lng});
      way["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${center.lat},${center.lng});
      node["building"="mosque"](around:5000,${center.lat},${center.lng});
      way["building"="mosque"](around:5000,${center.lat},${center.lng});
    );
    out center 20;
  `;
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: `data=${encodeURIComponent(overpass)}`,
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    return { source: 'openstreetmap', center, mosques: [] };
  }

  const body = (await response.json()) as {
    elements?: Array<{
      id: number;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: { name?: string; 'addr:street'?: string; 'addr:city'?: string };
    }>;
  };

  const mosques = (body.elements ?? [])
    .map((element) => {
      const latitude = element.lat ?? element.center?.lat;
      const longitude = element.lon ?? element.center?.lon;
      if (latitude == null || longitude == null) return null;
      const address = [element.tags?.['addr:street'], element.tags?.['addr:city']].filter(Boolean).join(', ');
      return {
        id: `osm-${element.id}`,
        name: element.tags?.name || 'Masjid',
        address: address || center.label,
        lat: latitude,
        lng: longitude,
        distanceMeters: haversineMeters(lat, lng, latitude, longitude),
      };
    })
    .filter((mosque): mosque is Mosque => mosque != null)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  return { source: 'openstreetmap', center, mosques };
}

async function nominatimMosques(lat: number, lng: number, originLat: number, originLng: number): Promise<Mosque[]> {
  const delta = 0.12;
  const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent('mosque')}&format=jsonv2&limit=15&bounded=1&viewbox=${viewbox}`;
  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return [];
    const body = (await response.json()) as Array<{
      place_id: number;
      name?: string;
      display_name?: string;
      lat: string;
      lon: string;
    }>;
    const seen = new Set<string>();
    const mosques: Mosque[] = [];
    for (const place of body) {
      const latitude = Number(place.lat);
      const longitude = Number(place.lon);
      const name = place.name || 'Masjid';
      const key = `${name}:${latitude.toFixed(4)}:${longitude.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      mosques.push({
        id: `osm-${place.place_id}`,
        name,
        address: place.display_name || '',
        lat: latitude,
        lng: longitude,
        distanceMeters: haversineMeters(originLat, originLng, latitude, longitude),
      });
    }
    return mosques.sort((a, b) => a.distanceMeters - b.distanceMeters);
  } catch {
    return [];
  }
}
