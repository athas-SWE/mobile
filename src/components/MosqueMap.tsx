import { useEffect, useRef } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { GOOGLE_MAPS_API_KEY } from '@/services/config';
import type { MapMosque } from './mapTypes';

export type { MapMosque };

export function MosqueMap({
  center,
  mosques,
  selectedId,
  onSelect,
}: {
  center: { lat: number; lng: number };
  mosques: MapMosque[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const mapRef = useRef<MapView>(null);
  const selected = mosques.find((mosque) => mosque.id === selectedId);
  const focus = selected ?? center;
  const provider = Platform.OS === 'android' || GOOGLE_MAPS_API_KEY ? PROVIDER_GOOGLE : undefined;

  useEffect(() => {
    mapRef.current?.animateToRegion(
      {
        latitude: focus.lat,
        longitude: focus.lng,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      },
      280,
    );
  }, [focus.lat, focus.lng]);

  return (
    <MapView
      ref={mapRef}
      provider={provider}
      style={styles.map}
      showsUserLocation
      initialRegion={{
        latitude: center.lat,
        longitude: center.lng,
        latitudeDelta: 0.12,
        longitudeDelta: 0.12,
      }}>
      {mosques.map((mosque) => (
        <Marker
          key={mosque.id}
          coordinate={{ latitude: mosque.lat, longitude: mosque.lng }}
          title={mosque.name}
          pinColor={mosque.id === selectedId ? '#C8963E' : '#0E3B2E'}
          onPress={() => onSelect(mosque.id)}
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});
