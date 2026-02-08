import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { runTransferPipeline } from '@/src/transfer/autoTransfer';

export function useAppTransfer(): void {
  const run = useCallback(() => {
    runTransferPipeline().catch(() => {});
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, [run]);
}
