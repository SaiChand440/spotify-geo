import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Pressable, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { launchAuth } from '@/src/spotify/auth';
import { useAuth } from '@/src/spotify/auth-context';

const SPOTIFY_GREEN = '#1DB954';

export default function LoginScreen() {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const colorScheme = useColorScheme();
  const textSecondary = useThemeColor({}, 'textSecondary');

  useEffect(() => {
    if (isLoggedIn) router.replace('/(tabs)');
  }, [isLoggedIn, router]);

  async function handleLogin() {
    try {
      await launchAuth();
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <ThemedView
      style={[
        styles.container,
        { backgroundColor: Colors[colorScheme ?? 'light'].background },
      ]}>
      <View style={styles.hero}>
        <ThemedText type="title" style={styles.title}>
          Spotify AutoShift
        </ThemedText>
        <ThemedText style={[styles.subtitle, { color: textSecondary }]}>
          Sign in with Spotify to switch playback by place using WiFi and geofence.
        </ThemedText>
      </View>
      <Pressable
        onPress={handleLogin}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}>
        <ThemedText style={styles.buttonText}>Log in with Spotify</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xxl,
  },
  hero: { marginBottom: Spacing.xxxl, alignItems: 'center', paddingHorizontal: Spacing.lg },
  title: {
    textAlign: 'center',
    marginBottom: Spacing.lg,
    letterSpacing: -0.5,
  },
  subtitle: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
  },
  button: {
    backgroundColor: SPOTIFY_GREEN,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: Radius.full,
    minWidth: 240,
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.88 },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
});
