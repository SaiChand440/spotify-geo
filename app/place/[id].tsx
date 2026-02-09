import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getCurrentPosition } from '@/src/location/position';
import { getPlace, savePlace, deletePlace, createPlace } from '@/src/places/store';
import { getDevices, type SpotifyDevice } from '@/src/spotify/api';
import type { Place } from '@/src/places/types';

export default function PlaceEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isNew = id === 'new';
  const [place, setPlace] = useState<Place | null>(null);
  const [devices, setDevices] = useState<SpotifyDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const colorScheme = useColorScheme();
  const surface = useThemeColor({}, 'surface');
  const border = useThemeColor({}, 'border');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const inputBg = useThemeColor({}, 'inputBg');
  const tint = useThemeColor({}, 'tint');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!isNew && id) {
        const p = await getPlace(id);
        setPlace(p ?? null);
      } else {
        setPlace(
          createPlace({
            name: '',
            geofence_lat: null,
            geofence_lng: null,
            geofence_radius_m: null,
            wifi_ssid: null,
            preferred_device_name: '',
          })
        );
      }
      const devs = await getDevices();
      setDevices(devs);
    } catch (e) {
      console.error(e);
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id, isNew, router]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (patch: Partial<Place>) => {
    if (place) setPlace({ ...place, ...patch });
  };

  async function handleSave() {
    if (!place || !place.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }
    setSaving(true);
    try {
      await savePlace(place);
      router.back();
    } catch (e) {
      Alert.alert('Error', String(e));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!place || isNew) return;
    Alert.alert('Delete place', `Delete "${place.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deletePlace(place.id);
          router.back();
        },
      },
    ]);
  }

  const NUDGE_LAT = 0.000045;
  const NUDGE_LNG = 0.00006;

  function nudgeCenter(direction: 'N' | 'S' | 'E' | 'W') {
    if (!place || place.geofence_lat == null || place.geofence_lng == null) return;
    const lat =
      place.geofence_lat +
      (direction === 'N' ? NUDGE_LAT : direction === 'S' ? -NUDGE_LAT : 0);
    const lng =
      place.geofence_lng +
      (direction === 'E' ? NUDGE_LNG : direction === 'W' ? -NUDGE_LNG : 0);
    update({ geofence_lat: lat, geofence_lng: lng });
  }

  async function handleUseCurrentLocation() {
    if (!place) return;
    setGettingLocation(true);
    try {
      const coords = await getCurrentPosition({ highAccuracy: true });
      if (coords) {
        update({
          geofence_lat: coords.latitude,
          geofence_lng: coords.longitude,
          geofence_radius_m: place.geofence_radius_m ?? 5,
        });
      } else {
        Alert.alert(
          'Location unavailable',
          'Allow location access in Settings and try again, or enter coordinates manually.'
        );
      }
    } catch {
      Alert.alert('Location error', 'Could not get current position.');
    } finally {
      setGettingLocation(false);
    }
  }

  if (loading || !place) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator size="large" color={tint} />
      </ThemedView>
    );
  }

  const sectionTitle = [styles.sectionTitle, { color: textSecondary }];
  const inputStyle = [
    styles.input,
    { backgroundColor: inputBg, borderColor: border, color: Colors[colorScheme ?? 'light'].text },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.flex, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <ThemedText style={sectionTitle}>Name</ThemedText>
        <TextInput
          style={inputStyle}
          value={place.name}
          onChangeText={(t) => update({ name: t })}
          placeholder="e.g. Home"
          placeholderTextColor={textSecondary}
        />

        <ThemedText style={sectionTitle}>WiFi SSID (optional)</ThemedText>
        <TextInput
          style={inputStyle}
          value={place.wifi_ssid ?? ''}
          onChangeText={(t) => update({ wifi_ssid: t.trim() || null })}
          placeholder="Network name"
          placeholderTextColor={textSecondary}
          autoCapitalize="none"
        />

        <ThemedText style={sectionTitle}>Geofence (optional)</ThemedText>
        <ThemedText style={[styles.hint, { color: textSecondary }]}>
          Stand in this room, then tap to use your current location as the centre.
        </ThemedText>
        <Pressable
          onPress={handleUseCurrentLocation}
          disabled={gettingLocation}
          style={({ pressed }) => [
            styles.useLocationButton,
            { borderColor: tint },
            gettingLocation && styles.useLocationButtonDisabled,
            pressed && { opacity: 0.9 },
          ]}>
          <ThemedText style={[styles.useLocationButtonText, { color: tint }]}>
            {gettingLocation ? 'Getting location…' : 'Use current location'}
          </ThemedText>
        </Pressable>
        <ThemedText style={[styles.hint, { color: textSecondary }]}>
          Or enter latitude, longitude, radius (m)
        </ThemedText>
        {(place.geofence_lat != null && place.geofence_lng != null) && (
          <View style={styles.nudgeRow}>
            <ThemedText style={[styles.nudgeLabel, { color: textSecondary }]}>Nudge centre ~5m</ThemedText>
            <View style={styles.nudgeButtons}>
              {(['N', 'S', 'E', 'W'] as const).map((dir) => (
                <Pressable
                  key={dir}
                  onPress={() => nudgeCenter(dir)}
                  style={({ pressed }) => [
                    styles.nudgeBtn,
                    { backgroundColor: surface, borderColor: border },
                    pressed && { opacity: 0.8 },
                  ]}>
                  <ThemedText style={styles.nudgeBtnText}>{dir}</ThemedText>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <View style={styles.row}>
          <TextInput
            style={[inputStyle, styles.inputSmall]}
            value={place.geofence_lat != null ? String(place.geofence_lat) : ''}
            onChangeText={(t) => update({ geofence_lat: t ? Number(t) : null })}
            placeholder="Lat"
            placeholderTextColor={textSecondary}
            keyboardType="numbers-and-punctuation"
          />
          <TextInput
            style={[inputStyle, styles.inputSmall]}
            value={place.geofence_lng != null ? String(place.geofence_lng) : ''}
            onChangeText={(t) => update({ geofence_lng: t ? Number(t) : null })}
            placeholder="Lng"
            placeholderTextColor={textSecondary}
            keyboardType="numbers-and-punctuation"
          />
          <TextInput
            style={[inputStyle, styles.inputSmall]}
            value={place.geofence_radius_m != null ? String(place.geofence_radius_m) : ''}
            onChangeText={(t) => update({ geofence_radius_m: t ? Number(t) : null })}
            placeholder="m"
            placeholderTextColor={textSecondary}
            keyboardType="number-pad"
          />
        </View>

        <ThemedText style={sectionTitle}>Spotify device</ThemedText>
        <ThemedText style={[styles.hint, { color: textSecondary }]}>
          Choose the device for this place
        </ThemedText>
        {devices.length === 0 ? (
          <ThemedText style={[styles.muted, { color: textSecondary }]}>
            No devices available. Open Spotify on a device first.
          </ThemedText>
        ) : (
          devices.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => update({ preferred_device_name: d.name })}
              style={({ pressed }) => [
                styles.deviceRow,
                { backgroundColor: surface, borderColor: border },
                place.preferred_device_name === d.name && {
                  borderColor: tint,
                  backgroundColor: colorScheme === 'dark' ? 'rgba(45,212,191,0.12)' : 'rgba(13,148,136,0.08)',
                },
                pressed && { opacity: 0.9 },
              ]}>
              <ThemedText type="defaultSemiBold">{d.name}</ThemedText>
              <ThemedText style={[styles.deviceType, { color: textSecondary }]}>{d.type}</ThemedText>
            </Pressable>
          ))
        )}

        <View style={styles.actions}>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={({ pressed }) => [
              styles.button,
              styles.primary,
              { backgroundColor: tint },
              pressed && { opacity: 0.88 },
            ]}>
            <ThemedText style={styles.primaryButtonText}>
              {saving ? 'Saving…' : 'Save'}
            </ThemedText>
          </Pressable>
          {!isNew && (
            <Pressable
              onPress={handleDelete}
              style={({ pressed }) => [
                styles.button,
                styles.danger,
                { borderColor: Colors[colorScheme ?? 'light'].error },
                pressed && { opacity: 0.9 },
              ]}>
              <ThemedText style={[styles.dangerButtonText, { color: Colors[colorScheme ?? 'light'].error }]}>
                Delete place
              </ThemedText>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: Spacing.lg, paddingBottom: 48 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    marginTop: Spacing.lg,
  },
  hint: { fontSize: 13, marginBottom: Spacing.sm },
  muted: { fontSize: 14, marginVertical: Spacing.sm },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    fontSize: 16,
    minHeight: 48,
  },
  inputSmall: { flex: 1, minWidth: 72 },
  useLocationButton: {
    padding: 14,
    borderRadius: Radius.md,
    borderWidth: 2,
    marginBottom: Spacing.md,
    alignItems: 'center',
  },
  useLocationButtonDisabled: { opacity: 0.6 },
  useLocationButtonText: { fontWeight: '600', fontSize: 15 },
  nudgeRow: { marginBottom: Spacing.md },
  nudgeLabel: { fontSize: 12, marginBottom: 6 },
  nudgeButtons: { flexDirection: 'row', gap: Spacing.sm },
  nudgeBtn: {
    padding: 10,
    minWidth: 44,
    alignItems: 'center',
    borderRadius: Radius.sm,
    borderWidth: 1,
  },
  nudgeBtnText: { fontWeight: '600', fontSize: 14 },
  row: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  deviceRow: {
    padding: Spacing.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
  },
  deviceType: { fontSize: 13, marginTop: 2 },
  actions: { marginTop: Spacing.xxl, gap: Spacing.md },
  button: { padding: 14, borderRadius: Radius.md, alignItems: 'center' },
  primary: {},
  primaryButtonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  danger: { backgroundColor: 'transparent', borderWidth: 2 },
  dangerButtonText: { fontWeight: '600', fontSize: 16 },
});
