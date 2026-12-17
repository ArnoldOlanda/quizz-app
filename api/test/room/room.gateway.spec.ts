import { WsException } from '@nestjs/websockets';
import { RoomGateway } from 'src/room/room.gateway';

const ROOM_ID = '11111111-1111-4111-8111-111111111111';

function make(hostId: string | null = 'host') {
  const room = {
    id: ROOM_ID,
    roomCode: 'ROOM',
    host: hostId ? { id: hostId } : null,
    players: [{ id: 'me', name: 'Me' }],
  };
  const roomService = {
    joinRoom: jest.fn().mockResolvedValue(room),
    leaveRoom: jest.fn().mockResolvedValue(room),
    findByCode: jest.fn().mockResolvedValue(room),
  };
  const gameService = {
    create: jest.fn().mockResolvedValue({
      id: 'g1',
      room: { roomCode: 'ROOM' },
      quiz: { id: 'q', name: 'Quiz', difficulty: 'easy', questions: [{}, {}] },
    }),
    getHostIdOfRoom: jest.fn().mockResolvedValue(hostId),
  };
  const gateway = new RoomGateway(roomService as never, gameService as never, {} as never);
  const emit = jest.fn();
  const fetchSockets = jest.fn().mockResolvedValue([]);
  gateway.server = {
    to: jest.fn().mockReturnValue({ emit }),
    in: jest.fn().mockReturnValue({ fetchSockets }),
  } as never;
  return { gateway, roomService, gameService, emit };
}

const socketFor = (id?: string) => ({
  id: 's1',
  join: jest.fn(),
  leave: jest.fn(),
  data: id ? { user: { id } } : {},
});

describe('RoomGateway identity', () => {
  it('join-room uses socket.data.user.id and ignores any userId in the payload', async () => {
    const { gateway, roomService, emit } = make();
    const socket = socketFor('me');

    const result = await gateway.joinRoom(
      { roomId: ROOM_ID, userId: 'someone-else' } as never,
      socket as never,
    );

    expect(roomService.joinRoom).toHaveBeenCalledWith({ roomId: ROOM_ID, userId: 'me' });
    expect(socket.join).toHaveBeenCalledWith('ROOM');
    expect(emit).toHaveBeenCalledWith('player-joined', {
      player: { id: 'me', name: 'Me' },
      totalPlayers: 1,
      players: [{ id: 'me', name: 'Me' }],
    });
    expect(result.roomCode).toBe('ROOM');
  });

  it('leave-room uses socket.data.user.id', async () => {
    const { gateway, roomService, emit } = make();
    const socket = socketFor('me');

    await gateway.leaveRoom(
      { roomId: ROOM_ID, userId: 'someone-else' } as never,
      socket as never,
    );

    expect(roomService.leaveRoom).toHaveBeenCalledWith({ roomId: ROOM_ID, userId: 'me' });
    expect(emit).toHaveBeenCalledWith('player-left', expect.objectContaining({ playerId: 'me' }));
  });

  it('refuses events from an unauthenticated socket without changing state', async () => {
    const { gateway, roomService } = make();

    await expect(
      gateway.joinRoom({ roomId: ROOM_ID } as never, socketFor() as never),
    ).rejects.toBeInstanceOf(WsException);
    expect(roomService.joinRoom).not.toHaveBeenCalled();
  });
});

describe('RoomGateway host-only events', () => {
  it('close-room by the host closes the room and returns success', async () => {
    const { gateway, emit } = make('host');

    const result = await gateway.closeRoom(
      { roomCode: 'ROOM' } as never,
      socketFor('host') as never,
    );

    expect(result).toEqual({ success: true, roomCode: 'ROOM' });
    expect(emit).toHaveBeenCalledWith('room-closed', {
      roomCode: 'ROOM',
      reason: 'host_closed',
      message: 'The host has closed the room',
    });
  });

  it('close-room by a non-host (even claiming hostId) is rejected with no emission', async () => {
    const { gateway, emit } = make('host');

    await expect(
      gateway.closeRoom(
        { roomCode: 'ROOM', hostId: 'host' } as never,
        socketFor('intruder') as never,
      ),
    ).rejects.toBeInstanceOf(WsException);
    expect(emit).not.toHaveBeenCalled();
  });

  it('close-room on a room without host is rejected', async () => {
    const { gateway, emit } = make(null);

    await expect(
      gateway.closeRoom({ roomCode: 'ROOM' } as never, socketFor('x') as never),
    ).rejects.toBeInstanceOf(WsException);
    expect(emit).not.toHaveBeenCalled();
  });

  it('select-quiz by the host creates the game and emits quiz-selected', async () => {
    const { gateway, gameService, emit } = make('host');

    const result = await gateway.selectQuiz(
      { roomId: ROOM_ID, quizId: 'q' } as never,
      socketFor('host') as never,
    );

    expect(gameService.getHostIdOfRoom).toHaveBeenCalledWith(ROOM_ID);
    expect(gameService.create).toHaveBeenCalledWith({ roomId: ROOM_ID, quizId: 'q' });
    expect(emit).toHaveBeenCalledWith('quiz-selected', {
      quiz: { id: 'q', name: 'Quiz', difficulty: 'easy', totalQuestions: 2 },
      game: { id: 'g1' },
    });
    expect(result.id).toBe('g1');
  });

  it('select-quiz by a non-host is rejected and creates nothing', async () => {
    const { gateway, gameService, emit } = make('host');

    await expect(
      gateway.selectQuiz({ roomId: ROOM_ID, quizId: 'q' } as never, socketFor('intruder') as never),
    ).rejects.toBeInstanceOf(WsException);
    expect(gameService.create).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });
});
