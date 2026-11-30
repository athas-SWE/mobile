import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MapMosque } from './mapTypes';

export function MosqueMap({
  center,
  mosques,
  selectedId,
}: {
  center: { lat: number; lng: number };
  mosques: MapMosque[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const selected = mosques.find((mosque) => mosque.id === selectedId);
  const focus = selected ?? center;
  const src = `https://maps.google.com/maps?q=${focus.lat},${focus.lng}&z=15&output=embed`;

  return (
    <View style={styles.wrap}>
      {createElement('iframe', {
        title: 'Mosque map',
        src,
        style: { border: '0', width: '100%', height: '100%' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    minHeight: 220,
    backgroundColor: '#E7EFEA',
  },
});
