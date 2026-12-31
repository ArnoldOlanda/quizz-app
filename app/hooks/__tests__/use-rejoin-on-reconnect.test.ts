jest.mock('@/lib', () => ({
  getSocket: jest.fn(),
}));

import { renderHook } from '@testing-library/react-native';

import { getSocket } from '@/lib';
import { useGameStore } from '@/stores/game.store';
import { useRoomStore } from '@/stores/room.store';
import { useRejoinOnReconnect } from '../use-rejoin-on-reconnect';

const handlers: Record<string, (...args: unknown[]) => void> = {};
const fakeSocket = {
  on: jest.fn((event: string, handler: (...args: unknown[]) => void) => {
    handlers[event] = handler;
  }),
  off: jest.fn(),
  emit: jest.fn(),
};

const ROOM = { id: 'room-1', roomCode: 'ABCD1234' } as never;

/** The socket drops by itself and comes back. */
function reconnect(reason = 'transport close') {
  handlers.disconnect(reason);
  handlers.connect();
}

describe('useRejoinOnReconnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getSocket).mockReturnValue(fakeSocket as never);
    useRoomStore.setState({ room: null });
    useGameStore.getState().reset();
  });

  it('joins the room again when the socket comes back while waiting in a lobby', () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    reconnect();

    expect(fakeSocket.emit).toHaveBeenCalledTimes(1);
    expect(fakeSocket.emit).toHaveBeenCalledWith('join-room', { roomId: 'room-1' }, expect.any(Function));
  });

  it('reconnects to the running game instead when a game is in progress', () => {
    useRoomStore.setState({ room: ROOM });
    useGameStore.setState({ gameId: 'game-1', phase: 'question' });
    renderHook(() => useRejoinOnReconnect());

    reconnect();

    expect(fakeSocket.emit).toHaveBeenCalledTimes(1);
    expect(fakeSocket.emit).toHaveBeenCalledWith(
      'reconnect-to-game',
      { gameId: 'game-1' },
      expect.any(Function)
    );
  });

  it('does nothing on the first connection', () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    handlers.connect();

    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });

  it('does nothing when the person is not in a room', () => {
    renderHook(() => useRejoinOnReconnect());

    reconnect();

    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });

  it('does nothing after the person closed the socket on purpose', () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    reconnect('io client disconnect');

    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });

  it('joins only once per reconnection', () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    reconnect();
    handlers.connect();

    expect(fakeSocket.emit).toHaveBeenCalledTimes(1);
  });

  it('reports a rejected rejoin on the console without throwing', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    reconnect();
    const ack = fakeSocket.emit.mock.calls[0][2] as (response: unknown) => void;
    expect(() => ack({ error: 'Sala no disponible para unirse' })).not.toThrow();

    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('stops listening when it unmounts', () => {
    const { unmount } = renderHook(() => useRejoinOnReconnect());

    unmount();

    expect(fakeSocket.off).toHaveBeenCalledWith('connect', expect.any(Function));
    expect(fakeSocket.off).toHaveBeenCalledWith('disconnect', expect.any(Function));
  });
});
