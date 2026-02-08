import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getAllPlaces } from '@/src/places/store';
import type { Place } from '@/src/places/types';

export default function PlacesScreen() {
  const router = useRouter();
  const [places, setPlaces] = useState<Place[]>([]);
  const iconColor = useThemeColor({}, 'icon');

  const load = useCallback(async () => {
    const list = await getAllPlaces();
    setPlaces(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={places}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <ThemedText style={styles.empty}>
            No places yet. Add one and assign a Spotify device.
          </ThemedText>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/place/${item.id}`)}
            style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
            <ThemedText type="defaultSemiBold">{item.name}</ThemedText>
            <ThemedText style={styles.device}>{item.preferred_device_name || '—'}</ThemedText>
            <IconSymbol name="chevron.right" size={18} color={iconColor} style={styles.chevron} />
          </Pressable>
        )}
      />
      <Pressable
        onPress={() => router.push('/place/new')}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}>
        <IconSymbol name="plus" size={24} color="#fff" />
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: 16, paddingBottom: 80 },
  empty: { padding: 24, textAlign: 'center', opacity: 0.8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(128,128,128,0.3)',
  },
  rowPressed: { opacity: 0.8 },
  device: { flex: 1, marginLeft: 12, fontSize: 14, opacity: 0.8 },
  chevron: { opacity: 0.5 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0a7ea4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabPressed: { opacity: 0.9 },
});
