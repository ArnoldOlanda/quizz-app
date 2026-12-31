import { useEffect } from 'react';
import { router } from 'expo-router';

import { getSocket } from '@/lib';
import { roomService } from '@/services/room.service';
import { RoomStatus } from '@/types';
import { toast } from '@/stores/toast.store';
import { useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';

/** The API answered that the room does not exist (as opposed to not answering). */
function isRoomGone(error: unknown): boolean {
  return (error as { response?: { status?: number } } | null)?.response?.status === 404;
}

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
    // Bumped on every drop so an answer for an older connection is ignored.
    let connection = 0;

    const leaveRoom = () => {
      useRoomStore.getState().clearRoom();
      useGameStore.getState().reset();
      router.replace('/(app)');
      toast.info(
        'Saliste de la sala',
        'La partida ya empezó o la sala se cerró mientras no tenías conexión.'
      );
    };

    const handleDisconnect = (reason: string) => {
      connection += 1;
      dropped = reason !== 'io client disconnect';
    };

    const handleConnect = async () => {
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

      if (!inGame) {
        // The game may have started (or the room closed) while we were away.
        const current = connection;
        // Only a definite answer sends the player away: the room is no longer
        // waiting, or it does not exist. A failed request is expected right after
        // the network comes back, so it falls through to the join attempt.
        let joinable = true;
        try {
          const latest = await roomService.findByCode(room.roomCode);
          joinable = latest.status === RoomStatus.WAITING;
        } catch (error) {
          joinable = !isRoomGone(error);
        }
        if (current !== connection || useRoomStore.getState().room?.id !== room.id) {
          return;
        }
        if (!joinable) {
          leaveRoom();
          return;
        }
      }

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
