import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/src/spotify/auth-context';
import { logout } from '@/src/spotify/auth';
import { requestBackgroundLocationPermission } from '@/src/location/position';

export default function SettingsScreen() {
  const { checkAuth } = useAuth();
  const router = useRouter();
  const [backgroundLocation, setBackgroundLocation] = useState(false);
  const colorScheme = useColorScheme();
  const surface = useThemeColor({}, 'surface');
  const border = useThemeColor({}, 'border');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const tint = useThemeColor({}, 'tint');
  const errorColor = Colors[colorScheme ?? 'light'].error;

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

  const sectionCard = [styles.section, { backgroundColor: surface, borderColor: border }];

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      <View style={sectionCard}>
        <ThemedText style={styles.sectionTitle}>Permissions</ThemedText>
        <View style={styles.row}>
          <ThemedText style={styles.label}>Background location</ThemedText>
          <Switch
            value={backgroundLocation}
            onValueChange={handleBackgroundToggle}
            trackColor={{ false: border, true: tint }}
            thumbColor="#fff"
          />
        </View>
        <ThemedText style={[styles.hint, { color: textSecondary }]}>
          Allows switching playback when you enter or leave a place in the background.
        </ThemedText>
      </View>

      <View style={sectionCard}>
        <ThemedText style={styles.sectionTitle}>Spotify</ThemedText>
        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => [styles.dangerButton, pressed && { opacity: 0.9 }]}>
          <ThemedText style={[styles.dangerText, { color: errorColor }]}>
            Log out of Spotify
          </ThemedText>
        </Pressable>
      </View>

      <View style={sectionCard}>
        <ThemedText style={styles.sectionTitle}>About</ThemedText>
        <ThemedText style={[styles.about, { color: textSecondary }]}>
          Spotify AutoShift uses your location and WiFi to transfer playback to the device assigned to your current place. Requires Spotify Premium. No backend; all data stays on device.
        </ThemedText>
        <Pressable
          onPress={() => Linking.openURL('https://developer.spotify.com/documentation/web-api')}
          style={({ pressed }) => [styles.linkButton, pressed && { opacity: 0.9 }]}>
          <ThemedText style={[styles.linkText, { color: tint }]}>Spotify Web API</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: 48 },
  section: {
    marginBottom: Spacing.xl,
    padding: Spacing.xl,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.lg,
    opacity: 0.9,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  label: { flex: 1, fontSize: 16 },
  hint: { fontSize: 13, marginTop: Spacing.xs, lineHeight: 20 },
  dangerButton: { marginTop: Spacing.sm, paddingVertical: 12 },
  dangerText: { fontWeight: '600', fontSize: 16 },
  about: { marginTop: Spacing.xs, fontSize: 15, lineHeight: 22 },
  linkButton: { marginTop: Spacing.md },
  linkText: { fontWeight: '600', fontSize: 15 },
});
