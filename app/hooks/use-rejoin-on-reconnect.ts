import { useEffect } from 'react';

import { getSocket } from '@/lib';
import { useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';

/**
 * When the socket drops and comes back, the server no longer knows which room
 * it belongs to: the new connection is in no room, so the player stops
 * receiving the lobby and game events. This puts it back in the room it was
 * in, or in the running game.
 *
 * Only a drop the player did not ask for counts: closing the socket on
 * purpose (logout) is not followed by a rejoin.
 */
export function useRejoinOnReconnect() {
  useEffect(() => {
    const socket = getSocket();
    let dropped = false;

    const handleDisconnect = (reason: string) => {
      dropped = reason !== 'io client disconnect';
    };

    const handleConnect = () => {
      if (!dropped) {
        return;
      }
      dropped = false;

      const room = useRoomStore.getState().room;
      if (!room) {
        return;
      }

      const { gameId, phase } = useGameStore.getState();
      const inGame = gameId !== null && phase !== 'ended';
      const [event, payload] = inGame
        ? (['reconnect-to-game', { gameId }] as const)
        : (['join-room', { roomId: room.id }] as const);

      socket.emit(event, payload, (response?: { error?: string }) => {
        if (response?.error) {
          console.error(`[Socket] Could not rejoin (${event}):`, response.error);
        }
      });
    };

    socket.on('disconnect', handleDisconnect);
    socket.on('connect', handleConnect);

    return () => {
      socket.off('disconnect', handleDisconnect);
      socket.off('connect', handleConnect);
    };
  }, []);
}
