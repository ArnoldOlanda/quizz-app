jest.mock('@/lib', () => ({
  getSocket: jest.fn(),
}));

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
}));
jest.mock('@/services/room.service', () => ({
  roomService: { findByCode: jest.fn() },
}));

import { act, renderHook } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { router } from 'expo-router';

import { getSocket } from '@/lib';
import { roomService } from '@/services/room.service';
import { RoomStatus } from '@/types';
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

/** The socket drops by itself and comes back; waits for the room lookup. */
async function reconnect(reason = 'transport close') {
  handlers.disconnect(reason);
  await act(async () => {
    handlers.connect();
  });
}

const NOTICE_TITLE = 'Saliste de la sala';
const NOTICE_TEXT = 'La partida ya empezó o la sala se cerró mientras no tenías conexión.';

function expectLeftTheRoom() {
  expect(fakeSocket.emit).not.toHaveBeenCalled();
  expect(useRoomStore.getState().room).toBeNull();
  expect(useGameStore.getState().gameId).toBeNull();
  expect(router.replace).toHaveBeenCalledWith('/(app)');
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  expect(Alert.alert).toHaveBeenCalledWith(NOTICE_TITLE, NOTICE_TEXT);
}

describe('useRejoinOnReconnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getSocket).mockReturnValue(fakeSocket as never);
    useRoomStore.setState({ room: null });
    useGameStore.getState().reset();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest
      .mocked(roomService.findByCode)
      .mockResolvedValue({ ...(ROOM as object), status: RoomStatus.WAITING } as never);
  });

  it('joins the room again when the socket comes back while waiting in a lobby', async () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expect(fakeSocket.emit).toHaveBeenCalledTimes(1);
    expect(fakeSocket.emit).toHaveBeenCalledWith('join-room', { roomId: 'room-1' }, expect.any(Function));
  });

  it('reconnects to the running game instead when a game is in progress', async () => {
    useRoomStore.setState({ room: ROOM });
    useGameStore.setState({ gameId: 'game-1', phase: 'question' });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expect(fakeSocket.emit).toHaveBeenCalledTimes(1);
    expect(fakeSocket.emit).toHaveBeenCalledWith(
      'reconnect-to-game',
      { gameId: 'game-1' },
      expect.any(Function)
    );
  });

  it('does nothing on the first connection', async () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    handlers.connect();

    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });

  it('does nothing when the person is not in a room', async () => {
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });

  it('does nothing after the person closed the socket on purpose', async () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect('io client disconnect');

    expect(fakeSocket.emit).not.toHaveBeenCalled();
    expect(roomService.findByCode).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('joins only once per reconnection', async () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();
    handlers.connect();

    expect(fakeSocket.emit).toHaveBeenCalledTimes(1);
  });

  it('reports a rejected rejoin on the console without throwing', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();
    const ack = fakeSocket.emit.mock.calls[0][2] as (response: unknown) => void;
    expect(() => ack({ error: 'Sala no disponible para unirse' })).not.toThrow();

    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('checks the room by its code before joining it again', async () => {
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expect(roomService.findByCode).toHaveBeenCalledWith('ABCD1234');
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('leaves the room with a notice when the game already started', async () => {
    jest
      .mocked(roomService.findByCode)
      .mockResolvedValue({ ...(ROOM as object), status: RoomStatus.IN_PROGRESS } as never);
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expectLeftTheRoom();
  });

  it('leaves the room with a notice when the room no longer exists (404)', async () => {
    jest
      .mocked(roomService.findByCode)
      .mockRejectedValue({ response: { status: 404 } });
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expectLeftTheRoom();
  });

  it('still tries to rejoin when the lookup fails for lack of network', async () => {
    jest.mocked(roomService.findByCode).mockRejectedValue(new Error('Network Error'));
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expect(fakeSocket.emit).toHaveBeenCalledWith(
      'join-room',
      { roomId: ROOM.id },
      expect.any(Function)
    );
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('still tries to rejoin when the lookup fails with a server error', async () => {
    jest
      .mocked(roomService.findByCode)
      .mockRejectedValue({ response: { status: 503 } });
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expect(fakeSocket.emit).toHaveBeenCalledWith(
      'join-room',
      { roomId: ROOM.id },
      expect.any(Function)
    );
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('does nothing when the room was left while the lookup was in flight', async () => {
    let resolve!: (room: unknown) => void;
    jest.mocked(roomService.findByCode).mockReturnValue(new Promise((r) => (resolve = r)) as never);
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    handlers.disconnect('transport close');
    handlers.connect();
    useRoomStore.setState({ room: null });
    await act(async () => {
      resolve({ ...(ROOM as object), status: RoomStatus.IN_PROGRESS });
    });

    expect(fakeSocket.emit).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('does nothing when the socket dropped again while the lookup was in flight', async () => {
    let resolve!: (room: unknown) => void;
    jest.mocked(roomService.findByCode).mockReturnValue(new Promise((r) => (resolve = r)) as never);
    useRoomStore.setState({ room: ROOM });
    renderHook(() => useRejoinOnReconnect());

    handlers.disconnect('transport close');
    handlers.connect();
    handlers.disconnect('transport close');
    await act(async () => {
      resolve({ ...(ROOM as object), status: RoomStatus.WAITING });
    });

    expect(fakeSocket.emit).not.toHaveBeenCalled();
  });

  it('does not look the room up when a game is in progress', async () => {
    useRoomStore.setState({ room: ROOM });
    useGameStore.setState({ gameId: 'game-1', phase: 'question' });
    renderHook(() => useRejoinOnReconnect());

    await reconnect();

    expect(roomService.findByCode).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('stops listening when it unmounts', async () => {
    const { unmount } = renderHook(() => useRejoinOnReconnect());

    unmount();

    expect(fakeSocket.off).toHaveBeenCalledWith('connect', expect.any(Function));
    expect(fakeSocket.off).toHaveBeenCalledWith('disconnect', expect.any(Function));
  });
});
