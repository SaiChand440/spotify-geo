import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { runTransferPipeline } from '@/src/transfer/autoTransfer';

export default function HomeScreen() {
  const [status, setStatus] = useState<{
    place: string | null;
    device: string | null;
    transferred: boolean;
    error: string | null;
    loading: boolean;
  }>({ place: null, device: null, transferred: false, error: null, loading: false });

  const run = useCallback(async () => {
    setStatus((s) => ({ ...s, loading: true, error: null }));
    try {
      const result = await runTransferPipeline({ force: true });
      setStatus({
        place: result.place?.name ?? null,
        device: result.device?.name ?? null,
        transferred: result.transferred,
        error: null,
        loading: false,
      });
    } catch (e) {
      setStatus((s) => ({
        ...s,
        loading: false,
        error: e instanceof Error ? e.message : String(e),
      }));
    }
  }, []);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={status.loading} onRefresh={run} />
      }>
      <ThemedView style={styles.block}>
        <ThemedText type="title">AutoShift</ThemedText>
        <ThemedText style={styles.subtitle}>
          Current place and device are resolved from WiFi and location. Pull to refresh or tap below.
        </ThemedText>
      </ThemedView>
      <ThemedView style={styles.block}>
        {status.loading ? (
          <ActivityIndicator size="small" style={styles.loader} />
        ) : (
          <>
            <ThemedText style={styles.label}>Current place</ThemedText>
            <ThemedText type="defaultSemiBold">
              {status.place ?? '—'}
            </ThemedText>
            <ThemedText style={styles.label}>Device</ThemedText>
            <ThemedText type="defaultSemiBold">
              {status.device ?? '—'}
            </ThemedText>
            {status.transferred && (
              <ThemedText style={styles.success}>Playback transferred.</ThemedText>
            )}
            {status.error && (
              <ThemedText style={styles.error}>{status.error}</ThemedText>
            )}
          </>
        )}
        <Pressable
          onPress={run}
          disabled={status.loading}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
          <ThemedText style={styles.buttonText}>Refresh & transfer</ThemedText>
        </Pressable>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  block: { marginBottom: 24 },
  subtitle: { marginTop: 8, opacity: 0.9 },
  label: { marginTop: 12, marginBottom: 4, fontSize: 14, opacity: 0.8 },
  loader: { marginVertical: 16 },
  success: { marginTop: 12, color: '#0a7ea4' },
  error: { marginTop: 12, color: '#c00' },
  button: {
    marginTop: 20,
    backgroundColor: '#0a7ea4',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
