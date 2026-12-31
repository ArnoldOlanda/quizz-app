import { useEffect } from 'react';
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
      // Not console.error: a dropped network is expected and would raise the
      // dev red box. The connection toast tells the person instead.
      console.log('[Socket] Connection error:', error.message);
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

  const emit = <T = any>(event: string, data?: any): Promise<T> => {
    return new Promise((resolve, reject) => {
      socket.emit(event, data, (response: any) => {
        if (response?.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  };

  const on = (event: string, callback: (...args: any[]) => void) => {
    socket.on(event, callback);
    return () => {
      socket.off(event, callback);
    };
  };

  const off = (event: string, callback?: (...args: any[]) => void) => {
    if (callback) {
      socket.off(event, callback);
    } else {
      socket.off(event);
    }
  };

  return {
    socket,
    isConnected,
    emit,
    on,
    off,
  };
}
