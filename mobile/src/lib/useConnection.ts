import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getStatus } from './api';
import type { Settings } from './types';

export type ConnectionState = 'online' | 'offline' | 'busy' | 'checking' | 'demo';

const POLL_MS = 5000;

/** Polls /api/status while the screen is focused. */
export function useConnection(settings: Settings) {
  const [state, setState] = useState<ConnectionState>('checking');

  const check = useCallback(async () => {
    if (settings.demoMode) return setState('demo');
    try {
      const status = await getStatus(settings);
      setState(status.busy ? 'busy' : 'online');
    } catch {
      setState('offline');
    }
  }, [settings]);

  useFocusEffect(
    useCallback(() => {
      check();
      const id = setInterval(check, POLL_MS);
      return () => clearInterval(id);
    }, [check]),
  );

  return { state, refresh: check };
}
