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
    const response = await fetch(`${API_URL}/v1/mosques?${params.toString()}`);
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

  const overpass = `
    [out:json][timeout:20];
    (
      node["amenity"="place_of_worship"]["religion"="muslim"](around:8000,${center.lat},${center.lng});
      way["amenity"="place_of_worship"]["religion"="muslim"](around:8000,${center.lat},${center.lng});
    );
    out center 30;
  `;
  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: `data=${encodeURIComponent(overpass)}`,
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
