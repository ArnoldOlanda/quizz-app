jest.mock('@/lib', () => ({
  getSocket: jest.fn(),
}));

import { renderHook } from '@testing-library/react-native';

import { getSocket } from '@/lib';
import { useSocket } from '../use-socket';

const mockedGetSocket = jest.mocked(getSocket);

const fakeSocket = {
  connected: false,
  on: jest.fn(),
  off: jest.fn(),
  emit: jest.fn(),
};

describe('useSocket', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fakeSocket.connected = false;
    fakeSocket.on.mockClear();
    fakeSocket.off.mockClear();
    fakeSocket.emit.mockClear();
    mockedGetSocket.mockReturnValue(fakeSocket as never);
  });

  it('exposes the socket, isConnected, emit, on, and off from useSocket()', () => {
    const { result } = renderHook(() => useSocket());

    expect(result.current.socket).toBe(fakeSocket);
    expect(result.current.isConnected).toBe(false);
    expect(typeof result.current.emit).toBe('function');
    expect(typeof result.current.on).toBe('function');
    expect(typeof result.current.off).toBe('function');
  });

  it('reflects socket.connected in isConnected at render time', () => {
    fakeSocket.connected = true;
    const { result } = renderHook(() => useSocket());
    expect(result.current.isConnected).toBe(true);
  });

  it('registers connect, disconnect, and connect_error listeners on mount', () => {
    renderHook(() => useSocket());

    expect(fakeSocket.on).toHaveBeenCalledTimes(3);
    expect(fakeSocket.on).toHaveBeenCalledWith('connect', expect.any(Function));
    expect(fakeSocket.on).toHaveBeenCalledWith('disconnect', expect.any(Function));
    expect(fakeSocket.on).toHaveBeenCalledWith('connect_error', expect.any(Function));
  });

  it('removes the exact same listeners it added on unmount', () => {
    const onCalls: Array<[string, (...args: unknown[]) => void]> = [];
    fakeSocket.on.mockImplementation((event, handler) => {
      onCalls.push([event, handler as (...args: unknown[]) => void]);
    });

    const { unmount } = renderHook(() => useSocket());
    expect(onCalls).toHaveLength(3);

    unmount();

    expect(fakeSocket.off).toHaveBeenCalledTimes(3);
    onCalls.forEach(([event, handler]) => {
      expect(fakeSocket.off).toHaveBeenCalledWith(event, handler);
    });
  });

  describe('emit', () => {
    it('returns a promise that resolves with the ack response when there is no error', async () => {
      fakeSocket.emit.mockImplementation(
        (_event: string, _data: unknown, ack: (response: unknown) => void) => {
          ack({ result: 'success' });
        },
      );

      const { result } = renderHook(() => useSocket());
      const response = await result.current.emit('get-quiz', { id: 'q1' });

      expect(response).toEqual({ result: 'success' });
      expect(fakeSocket.emit).toHaveBeenCalledWith(
        'get-quiz',
        { id: 'q1' },
        expect.any(Function),
      );
    });

    it('returns a rejected promise when the ack response has an error field', async () => {
      fakeSocket.emit.mockImplementation(
        (_event: string, _data: unknown, ack: (response: unknown) => void) => {
          ack({ error: 'unauthorized' });
        },
      );

      const { result } = renderHook(() => useSocket());

      await expect(result.current.emit('get-quiz')).rejects.toThrow('unauthorized');
    });
  });

  describe('on / off', () => {
    it('on() registers a listener and returns an unsubscribe function that calls off with the same callback', () => {
      const { result } = renderHook(() => useSocket());
      const cb = jest.fn();

      const unsubscribe = result.current.on('quiz-update', cb);

      expect(fakeSocket.on).toHaveBeenCalledWith('quiz-update', cb);
      unsubscribe();
      expect(fakeSocket.off).toHaveBeenCalledWith('quiz-update', cb);
    });

    it('off() with a callback removes the specific listener', () => {
      const { result } = renderHook(() => useSocket());
      const cb = jest.fn();

      result.current.off('quiz-update', cb);

      expect(fakeSocket.off).toHaveBeenCalledWith('quiz-update', cb);
    });

    it('off() without a callback removes all listeners for that event', () => {
      const { result } = renderHook(() => useSocket());

      result.current.off('quiz-update');

      expect(fakeSocket.off).toHaveBeenCalledWith('quiz-update');
    });
  });
});
