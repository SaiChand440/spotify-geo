import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getAllPlaces } from '@/src/places/store';
import type { Place } from '@/src/places/types';

export default function PlacesScreen() {
  const router = useRouter();
  const [places, setPlaces] = useState<Place[]>([]);
  const colorScheme = useColorScheme();
  const surface = useThemeColor({}, 'surface');
  const border = useThemeColor({}, 'border');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const tint = useThemeColor({}, 'tint');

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
    <ThemedView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
      <FlatList
        data={places}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={[styles.emptyCard, { backgroundColor: surface, borderColor: border }]}>
            <View style={[styles.emptyIconWrap, { backgroundColor: Colors[colorScheme ?? 'light'].borderSubtle }]}>
              <IconSymbol name="mappin.circle.fill" size={40} color={textSecondary} />
            </View>
            <ThemedText style={styles.emptyTitle}>No places yet</ThemedText>
            <ThemedText style={[styles.emptySubtitle, { color: textSecondary }]}>
              Add a place and assign a Spotify device for automatic transfer.
            </ThemedText>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/place/${item.id}`)}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: surface, borderColor: border },
              pressed && styles.rowPressed,
            ]}>
            <View style={styles.rowContent}>
              <ThemedText type="defaultSemiBold" style={styles.rowName}>{item.name}</ThemedText>
              <ThemedText style={[styles.device, { color: textSecondary }]}>
                {item.preferred_device_name || 'No device'}
              </ThemedText>
            </View>
            <IconSymbol name="chevron.right" size={20} color={textSecondary} />
          </Pressable>
        )}
      />
      <Pressable
        onPress={() => router.push('/place/new')}
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: tint },
          pressed && styles.fabPressed,
        ]}>
        <IconSymbol name="plus" size={26} color="#fff" />
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: Spacing.lg, paddingBottom: 100 },
  emptyCard: {
    marginTop: Spacing.xxl,
    padding: Spacing.xxxl,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginBottom: Spacing.sm },
  emptySubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
  },
  rowPressed: { opacity: 0.9 },
  rowContent: { flex: 1 },
  rowName: { fontSize: 16, marginBottom: 2 },
  device: { fontSize: 14 },
  fab: {
    position: 'absolute',
    right: Spacing.xl,
    bottom: 32,
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  fabPressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
});
