import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/src/spotify/auth-context';
import { logout } from '@/src/spotify/auth';
import { requestBackgroundLocationPermission } from '@/src/location/position';

export default function SettingsScreen() {
  const { checkAuth } = useAuth();
  const router = useRouter();
  const [backgroundLocation, setBackgroundLocation] = useState(false);

  async function handleLogout() {
    Alert.alert('Log out', 'Sign out of Spotify?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          checkAuth();
          router.replace('/login');
        },
      },
    ]);
  }

  async function handleBackgroundToggle(value: boolean) {
    if (value) {
      const granted = await requestBackgroundLocationPermission();
      setBackgroundLocation(granted);
      if (!granted) {
        Alert.alert(
          'Permission',
          'Background location is needed for automatic transfer when you arrive or leave a place. You can enable it in System Settings.'
        );
      }
    } else {
      setBackgroundLocation(false);
    }
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">Permissions</ThemedText>
        <ThemedView style={styles.row}>
          <ThemedText style={styles.label}>Background location</ThemedText>
          <Switch
            value={backgroundLocation}
            onValueChange={handleBackgroundToggle}
          />
        </ThemedView>
        <ThemedText style={styles.hint}>
          Allows switching playback when you enter or leave a place in the background.
        </ThemedText>
      </ThemedView>
      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">Spotify</ThemedText>
        <Pressable onPress={handleLogout} style={styles.button}>
          <ThemedText style={styles.dangerText}>Log out of Spotify</ThemedText>
        </Pressable>
      </ThemedView>
      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">About</ThemedText>
        <ThemedText style={styles.about}>
          Spotify AutoShift uses your location and WiFi to transfer playback to the device assigned to your current place. Requires Spotify Premium. No backend; all data stays on device.
        </ThemedText>
        <Pressable onPress={() => Linking.openURL('https://developer.spotify.com/documentation/web-api')}>
          <ThemedText type="link">Spotify Web API</ThemedText>
        </Pressable>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  section: { marginBottom: 28 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  label: { flex: 1 },
  hint: { fontSize: 12, opacity: 0.8, marginTop: 6 },
  button: { marginTop: 12, paddingVertical: 10 },
  dangerText: { color: '#c00', fontWeight: '600' },
  about: { marginTop: 8, opacity: 0.9 },
});
