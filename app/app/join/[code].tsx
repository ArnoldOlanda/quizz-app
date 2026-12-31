import { useEffect } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

import { useAuthStore } from '@/stores/auth.store';
import { useGameStore } from '@/stores/game.store';
import { usePendingJoinStore } from '@/stores/pending-join.store';
import { useRoomStore } from '@/stores/room.store';
import { toast } from '@/stores/toast.store';

/** Same shape the API generates: eight letters or digits. */
const ROOM_CODE_PATTERN = /^[A-Z0-9]{8}$/;

/**
 * Receives `https://<api host>/join/<code>` (Android App Link) and
 * `com.arnoldolanda.quizzapp://join/<code>`. It keeps the code for the home
 * screen, which joins the room with it. Without a session the code waits
 * through login. A game in progress is never left for a link: the person is
 * warned and stays in the game.
 */
export default function JoinLinkScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const inRoom = useRoomStore((s) => s.room !== null);
  const hasGame = useGameStore((s) => s.gameId !== null && s.phase !== 'ended');
  const inGame = isAuthenticated && inRoom && hasGame;

  useEffect(() => {
    const normalized = (code ?? '').toUpperCase();
    if (!ROOM_CODE_PATTERN.test(normalized)) {
      return;
    }
    if (inGame) {
      toast.info(
        'Ya estás en una partida',
        'Cuando termine la partida podrás usar el link para unirte a la otra sala.'
      );
      return;
    }
    usePendingJoinStore.getState().setCode(normalized);
  }, [code, inGame]);

  if (inGame) {
    return <Redirect href="/(app)/game/play" />;
  }

  return <Redirect href={isAuthenticated ? '/(app)/(tabs)' : '/(auth)/login'} />;
}
