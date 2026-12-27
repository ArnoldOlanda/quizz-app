import { useEffect } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

import { useAuthStore } from '@/stores/auth.store';
import { usePendingJoinStore } from '@/stores/pending-join.store';

/** Same shape the API generates: eight letters or digits. */
const ROOM_CODE_PATTERN = /^[A-Z0-9]{8}$/;

/**
 * Receives `https://<api host>/join/<code>` (Android App Link) and
 * `com.arnoldolanda.quizzapp://join/<code>`. It keeps the code for the home
 * screen, which prefills the join field; it never joins by itself. Without a
 * session the code waits through login.
 */
export default function JoinLinkScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    const normalized = (code ?? '').toUpperCase();
    if (ROOM_CODE_PATTERN.test(normalized)) {
      usePendingJoinStore.getState().setCode(normalized);
    }
  }, [code]);

  return <Redirect href={isAuthenticated ? '/(app)/(tabs)' : '/(auth)/login'} />;
}
