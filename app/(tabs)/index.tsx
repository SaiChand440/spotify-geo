import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeColor } from '@/hooks/use-theme-color';
import { runTransferPipeline } from '@/src/transfer/autoTransfer';

const AUTO_REFRESH_MS = 1000;

export default function HomeScreen() {
  const [status, setStatus] = useState<{
    place: string | null;
    device: string | null;
    transferred: boolean;
    error: string | null;
    loading: boolean;
  }>({ place: null, device: null, transferred: false, error: null, loading: false });
  const loadingRef = useRef(false);
  const colorScheme = useColorScheme();
  const surface = useThemeColor({}, 'surface');
  const border = useThemeColor({}, 'border');
  const textSecondary = useThemeColor({}, 'textSecondary');
  const tint = useThemeColor({}, 'tint');

  const refresh = useCallback(async (showLoading: boolean, forcePipeline = false) => {
    if (loadingRef.current) return;
    if (showLoading) {
      loadingRef.current = true;
      setStatus((s) => ({ ...s, loading: true, error: null }));
    }
    try {
      const result = await runTransferPipeline({ force: showLoading || forcePipeline });
      setStatus((s) => ({
        ...s,
        ...(result.place != null || result.device != null
          ? {
              place: result.place?.name ?? null,
              device: result.device?.name ?? null,
              transferred: result.transferred,
              error: null,
            }
          : {}),
        loading: false,
      }));
    } catch (e) {
      setStatus((s) => ({
        ...s,
        loading: false,
        error: e instanceof Error ? e.message : String(e),
      }));
    } finally {
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => refresh(false, true), 100);
    const id = setInterval(() => refresh(false, false), AUTO_REFRESH_MS);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, [refresh]);

  const run = useCallback(() => refresh(true), [refresh]);

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={status.loading}
          onRefresh={run}
          tintColor={tint}
        />
      }
      showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <ThemedText type="title" style={styles.title}>
          AutoShift
        </ThemedText>
        <ThemedText style={[styles.subtitle, { color: textSecondary }]}>
          Playback follows you. We use WiFi and location to pick the right place and device.
        </ThemedText>
      </View>

      <View style={[styles.card, { backgroundColor: surface, borderColor: border }]}>
        <ThemedText style={styles.cardTitle}>Current status</ThemedText>
        {status.loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="small" color={tint} />
            <ThemedText style={[styles.loadingLabel, { color: textSecondary }]}>
              Resolving…
            </ThemedText>
          </View>
        ) : (
          <>
            <View style={styles.row}>
              <ThemedText style={[styles.label, { color: textSecondary }]}>Place</ThemedText>
              <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.value}>
                {status.place ?? '—'}
              </ThemedText>
            </View>
            <View style={[styles.row, styles.rowLast]}>
              <ThemedText style={[styles.label, { color: textSecondary }]}>Device</ThemedText>
              <ThemedText type="defaultSemiBold" numberOfLines={1} style={styles.value}>
                {status.device ?? '—'}
              </ThemedText>
            </View>
            {status.transferred && (
              <View style={styles.badge}>
                <IconSymbol name="paperplane.fill" size={14} color={Colors[colorScheme ?? 'light'].success} />
                <ThemedText style={[styles.success, { color: Colors[colorScheme ?? 'light'].success }]}>
                  Playback transferred
                </ThemedText>
              </View>
            )}
            {status.error && (
              <ThemedText style={[styles.error, { color: Colors[colorScheme ?? 'light'].error }]}>
                {status.error}
              </ThemedText>
            )}
          </>
        )}

        <Pressable
          onPress={run}
          disabled={status.loading}
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: tint },
            pressed && styles.buttonPressed,
          ]}>
          <ThemedText style={styles.buttonText}>Refresh & transfer</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: Spacing.xl, paddingBottom: 48 },
  hero: { marginBottom: Spacing.xxl },
  title: { marginBottom: Spacing.sm, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, lineHeight: 24, paddingRight: Spacing.sm },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.xl,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.lg,
    opacity: 0.9,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.md },
  rowLast: { marginBottom: 0 },
  label: { fontSize: 15 },
  value: { flex: 1, marginLeft: Spacing.md, textAlign: 'right' },
  loaderWrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginVertical: Spacing.md },
  loadingLabel: { fontSize: 15 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: Spacing.lg },
  success: { fontSize: 14, fontWeight: '600' },
  error: { marginTop: Spacing.lg, fontSize: 14 },
  button: {
    marginTop: Spacing.xxl,
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.88 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
