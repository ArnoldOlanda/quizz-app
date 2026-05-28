import { useEffect, useRef, useCallback } from 'react';
import { getSocket } from '@/lib';

export function useSocket() {
  const socket = getSocket();
  const isConnected = socket.connected;

  useEffect(() => {
    const handleConnect = () => {
      console.log('[Socket] Connected');
    };

    const handleDisconnect = (reason: string) => {
      console.log('[Socket] Disconnected:', reason);
    };

    const handleError = (error: Error) => {
      console.error('[Socket] Error:', error);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleError);
    };
  }, [socket]);

  const emit = useCallback(
    <T = any>(event: string, data?: any): Promise<T> => {
      return new Promise((resolve, reject) => {
        socket.emit(event, data, (response: any) => {
          if (response?.error) {
            reject(new Error(response.error));
          } else {
            resolve(response);
          }
        });
      });
    },
    [socket]
  );

  const on = useCallback(
    (event: string, callback: (...args: any[]) => void) => {
      socket.on(event, callback);
      return () => {
        socket.off(event, callback);
      };
    },
    [socket]
  );

  const off = useCallback(
    (event: string, callback?: (...args: any[]) => void) => {
      if (callback) {
        socket.off(event, callback);
      } else {
        socket.off(event);
      }
    },
    [socket]
  );

  return {
    socket,
    isConnected,
    emit,
    on,
    off,
  };
}
