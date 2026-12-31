import { useEffect } from 'react';

import { getSocket } from '@/lib';
import { toast, useToastStore } from '@/stores/toast.store';

const CONNECTION_KEY = 'connection';
const RESTORED_DURATION = 2500;

/**
 * Tells the person when the realtime connection is lost and when it is back.
 *
 * The lobby and the game live on the socket, so its state is the connection
 * that matters. While it is down the toast stays on screen; when it comes
 * back it is replaced by a short confirmation. Closing the socket on purpose
 * (logout) says nothing, and neither does a refused session: the socket does
 * not retry then (`socket.active` is false), so "no connection" would lie.
 *
 * Mounted once, for the signed-in part of the app.
 */
export function useConnectionToast() {
  useEffect(() => {
    const socket = getSocket();
    let offline = false;

    const markOffline = () => {
      if (offline) {
        return;
      }
      offline = true;
      toast.show({
        key: CONNECTION_KEY,
        tone: 'danger',
        title: 'Sin conexión',
        message: 'Reintentando conectar…',
        duration: null,
      });
    };

    const handleDisconnect = (reason: string) => {
      if (reason === 'io client disconnect') {
        return;
      }
      markOffline();
    };

    const handleConnectError = () => {
      if (socket.active) {
        markOffline();
      }
    };

    const handleConnect = () => {
      if (!offline) {
        return;
      }
      offline = false;
      toast.show({
        key: CONNECTION_KEY,
        tone: 'success',
        title: 'Conexión restablecida',
        message: 'Ya estás de vuelta.',
        duration: RESTORED_DURATION,
      });
    };

    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('connect', handleConnect);

    return () => {
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('connect', handleConnect);
      useToastStore.getState().dismissKey(CONNECTION_KEY);
    };
  }, []);
}
