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
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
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

  // ~5m in degrees at mid-latitudes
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
        <ActivityIndicator size="large" />
      </ThemedView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <ThemedText style={styles.label}>Name</ThemedText>
        <TextInput
          style={styles.input}
          value={place.name}
          onChangeText={(t) => update({ name: t })}
          placeholder="e.g. Home"
          placeholderTextColor="#888"
        />
        <ThemedText style={styles.label}>WiFi SSID (optional)</ThemedText>
        <TextInput
          style={styles.input}
          value={place.wifi_ssid ?? ''}
          onChangeText={(t) => update({ wifi_ssid: t.trim() || null })}
          placeholder="Network name"
          placeholderTextColor="#888"
          autoCapitalize="none"
        />
        <ThemedText style={styles.label}>Geofence (optional)</ThemedText>
        <ThemedText style={styles.hint}>Stand in this room, then tap to use your current location as the centre.</ThemedText>
        <Pressable
          onPress={handleUseCurrentLocation}
          disabled={gettingLocation}
          style={[styles.useLocationButton, gettingLocation && styles.useLocationButtonDisabled]}>
          <ThemedText style={styles.useLocationButtonText}>
            {gettingLocation ? 'Getting location…' : 'Use current location'}
          </ThemedText>
        </Pressable>
        <ThemedText style={styles.hint}>Or enter latitude, longitude, radius (m)</ThemedText>
        {(place.geofence_lat != null && place.geofence_lng != null) && (
          <ThemedView style={styles.nudgeRow}>
            <ThemedText style={styles.nudgeLabel}>Nudge centre ~5m</ThemedText>
            <ThemedView style={styles.nudgeButtons}>
              <Pressable onPress={() => nudgeCenter('N')} style={styles.nudgeBtn}>
                <ThemedText style={styles.nudgeBtnText}>N</ThemedText>
              </Pressable>
              <Pressable onPress={() => nudgeCenter('S')} style={styles.nudgeBtn}>
                <ThemedText style={styles.nudgeBtnText}>S</ThemedText>
              </Pressable>
              <Pressable onPress={() => nudgeCenter('E')} style={styles.nudgeBtn}>
                <ThemedText style={styles.nudgeBtnText}>E</ThemedText>
              </Pressable>
              <Pressable onPress={() => nudgeCenter('W')} style={styles.nudgeBtn}>
                <ThemedText style={styles.nudgeBtnText}>W</ThemedText>
              </Pressable>
            </ThemedView>
          </ThemedView>
        )}
        <ThemedView style={styles.row}>
          <TextInput
            style={[styles.input, styles.inputSmall]}
            value={place.geofence_lat != null ? String(place.geofence_lat) : ''}
            onChangeText={(t) => update({ geofence_lat: t ? Number(t) : null })}
            placeholder="Lat"
            placeholderTextColor="#888"
            keyboardType="numbers-and-punctuation"
          />
          <TextInput
            style={[styles.input, styles.inputSmall]}
            value={place.geofence_lng != null ? String(place.geofence_lng) : ''}
            onChangeText={(t) => update({ geofence_lng: t ? Number(t) : null })}
            placeholder="Lng"
            placeholderTextColor="#888"
            keyboardType="numbers-and-punctuation"
          />
          <TextInput
            style={[styles.input, styles.inputSmall]}
            value={place.geofence_radius_m != null ? String(place.geofence_radius_m) : ''}
            onChangeText={(t) => update({ geofence_radius_m: t ? Number(t) : null })}
            placeholder="m"
            placeholderTextColor="#888"
            keyboardType="number-pad"
          />
        </ThemedView>
        <ThemedText style={styles.label}>Spotify device</ThemedText>
        <ThemedText style={styles.hint}>Choose the device for this place</ThemedText>
        {devices.length === 0 ? (
          <ThemedText style={styles.muted}>No devices available. Open Spotify on a device first.</ThemedText>
        ) : (
          devices.map((d) => (
            <Pressable
              key={d.id}
              onPress={() => update({ preferred_device_name: d.name })}
              style={[
                styles.deviceRow,
                place.preferred_device_name === d.name && styles.deviceRowSelected,
              ]}>
              <ThemedText>{d.name}</ThemedText>
              <ThemedText style={styles.deviceType}>{d.type}</ThemedText>
            </Pressable>
          ))
        )}
        <ThemedView style={styles.actions}>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.button, styles.primary]}>
            <ThemedText style={styles.primaryButtonText}>
              {saving ? 'Saving…' : 'Save'}
            </ThemedText>
          </Pressable>
          {!isNew && (
            <Pressable onPress={handleDelete} style={[styles.button, styles.danger]}>
              <ThemedText style={styles.dangerButtonText}>Delete place</ThemedText>
            </Pressable>
          )}
        </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  label: { fontWeight: '600', marginBottom: 6, marginTop: 12 },
  hint: { fontSize: 12, opacity: 0.8, marginBottom: 6 },
  muted: { fontSize: 14, opacity: 0.7, marginVertical: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 48,
  },
  inputSmall: { flex: 1, minWidth: 80 },
  useLocationButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0a7ea4',
    marginBottom: 12,
    alignItems: 'center',
  },
  useLocationButtonDisabled: { opacity: 0.6 },
  useLocationButtonText: { color: '#0a7ea4', fontWeight: '600' },
  nudgeRow: { marginBottom: 12 },
  nudgeLabel: { fontSize: 12, opacity: 0.8, marginBottom: 6 },
  nudgeButtons: { flexDirection: 'row', gap: 8 },
  nudgeBtn: {
    padding: 10,
    minWidth: 44,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  nudgeBtnText: { fontWeight: '600', fontSize: 14 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  deviceRow: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    marginBottom: 8,
  },
  deviceRowSelected: { borderColor: '#0a7ea4', backgroundColor: 'rgba(10,126,164,0.1)' },
  deviceType: { fontSize: 12, opacity: 0.7, marginTop: 2 },
  actions: { marginTop: 24, gap: 12 },
  button: { padding: 14, borderRadius: 10, alignItems: 'center' },
  primary: { backgroundColor: '#0a7ea4' },
  primaryButtonText: { color: '#fff', fontWeight: '600' },
  danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#c00' },
  dangerButtonText: { color: '#c00', fontWeight: '600' },
});
