import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { exchangeCodeForTokens } from '@/src/spotify/auth';
import { useAuth } from '@/src/spotify/auth-context';

export default function CallbackScreen() {
  const router = useRouter();
  const { checkAuth } = useAuth();
  const params = useLocalSearchParams<{ code?: string; state?: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const code = params.code;

    if (!code) {
      router.replace('/(tabs)');
      return;
    }

    (async () => {
      try {
        await exchangeCodeForTokens(code);
        await checkAuth();
        if (!cancelled) router.replace('/(tabs)');
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params.code, checkAuth, router]);

  if (error) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText style={styles.error}>{error}</ThemedText>
        <ThemedText onPress={() => router.replace('/login')} type="link">
          Back to login
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.center}>
      <ActivityIndicator size="large" />
      <ThemedText style={styles.label}>Signing you in…</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  label: { marginTop: 12 },
  error: { color: '#c00', textAlign: 'center', marginBottom: 12 },
});
