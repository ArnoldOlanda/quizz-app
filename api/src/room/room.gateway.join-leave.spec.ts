import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RoomGateway } from './room.gateway';
import { RoomStatus } from './enums/roomStatus.enum';

const ROOM_ID = '11111111-1111-4111-8111-111111111111';

function makeRoom(over: Record<string, unknown> = {}) {
  return {
    id: ROOM_ID,
    roomCode: 'ROOM',
    status: RoomStatus.WAITING,
    host: { id: 'host' },
    players: [
      { id: 'host', name: 'Host' },
      { id: 'p1', name: 'P1' },
    ],
    ...over,
  };
}

function make(room = makeRoom()) {
  const afterLeave = { ...room, players: room.players.filter((p) => p.id !== 'p1') };
  const roomService = {
    findOne: jest.fn().mockResolvedValue(room),
    joinRoom: jest.fn().mockResolvedValue(room),
    leaveRoom: jest.fn().mockResolvedValue(afterLeave),
  };
  const gateway = new RoomGateway(roomService as never, {} as never, {} as never);
  const emit = jest.fn();
  gateway.server = { to: jest.fn().mockReturnValue({ emit }) } as never;
  const socket = { id: 's1', data: { user: { id: 'p1' } }, join: jest.fn(), leave: jest.fn() };
  const playerRooms = () => (gateway as never as { playerRooms: Map<string, unknown> }).playerRooms;
  return { gateway, roomService, emit, socket, afterLeave, playerRooms };
}

const dto = { roomId: ROOM_ID };

describe('RoomGateway join-room', () => {
  it('returns the room, tracks the socket and emits player-joined on success', async () => {
    const { gateway, roomService, emit, socket, playerRooms } = make();

    const result = await gateway.joinRoom(dto, socket as never);

    expect(roomService.joinRoom).toHaveBeenCalledWith({ roomId: ROOM_ID, userId: 'p1' });
    expect(result).toBe(await roomService.joinRoom.mock.results[0].value);
    expect(socket.join).toHaveBeenCalledWith('ROOM');
    expect(playerRooms().get('s1')).toEqual({ roomCode: 'ROOM', playerId: 'p1' });
    expect(emit).toHaveBeenCalledWith('player-joined', {
      player: { id: 'p1', name: 'P1' },
      totalPlayers: 2,
      players: [
        { id: 'host', name: 'Host' },
        { id: 'p1', name: 'P1' },
      ],
    });
  });

  it.each([
    ['BadRequest', new BadRequestException('Sala no disponible para unirse'), 'Sala no disponible para unirse'],
    ['NotFound', new NotFoundException('Sala no encontrada'), 'Sala no encontrada'],
  ])('returns { error } for %s and emits nothing', async (_n, err, message) => {
    const { gateway, roomService, emit, socket, playerRooms } = make();
    roomService.joinRoom.mockRejectedValue(err);

    await expect(gateway.joinRoom(dto, socket as never)).resolves.toEqual({ error: message });

    expect(emit).not.toHaveBeenCalled();
    expect(socket.join).not.toHaveBeenCalled();
    expect(playerRooms().size).toBe(0);
  });

  it('still rethrows unexpected errors', async () => {
    const { gateway, roomService, socket } = make();
    roomService.joinRoom.mockRejectedValue(new Error('db down'));
    await expect(gateway.joinRoom(dto, socket as never)).rejects.toThrow('db down');
  });
});

describe('RoomGateway leave-room', () => {
  it('does not hand the room to someone who is not in it', async () => {
    const room = makeRoom({
      status: RoomStatus.IN_PROGRESS,
      players: [{ id: 'host', name: 'Host' }],
    });
    const { gateway, roomService, emit, socket } = make(room);
    roomService.leaveRoom.mockRejectedValue(new BadRequestException('Sala no disponible para unirse'));

    const result = await gateway.leaveRoom(dto, socket as never);

    expect(result).toEqual({ error: 'Sala no disponible para unirse' });
    expect(socket.leave).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });

  it('answers with the error when a WAITING room rejects the leave for another reason', async () => {
    const { gateway, roomService, emit, socket, playerRooms } = make(makeRoom());
    roomService.leaveRoom.mockRejectedValue(new BadRequestException('otra razón'));
    playerRooms().set('s1', { roomCode: 'ROOM', playerId: 'p1' });

    const result = await gateway.leaveRoom(dto, socket as never);

    expect(result).toEqual({ error: 'otra razón' });
    expect(socket.leave).not.toHaveBeenCalled();
    expect(playerRooms().has('s1')).toBe(true);
    expect(emit).not.toHaveBeenCalled();
  });

  it.each([RoomStatus.IN_PROGRESS, RoomStatus.FINISHED])(
    'on a %s room does not throw, returns the room, leaves the socket room and emits no player-left',
    async (status) => {
      const room = makeRoom({ status });
      const { gateway, roomService, emit, socket, playerRooms } = make(room);
      roomService.leaveRoom.mockRejectedValue(new BadRequestException('Sala no disponible para unirse'));
      playerRooms().set('s1', { roomCode: 'ROOM', playerId: 'p1' });

      const result = await gateway.leaveRoom(dto, socket as never);

      expect(result).toBe(room);
      expect(socket.leave).toHaveBeenCalledWith('ROOM');
      expect(playerRooms().has('s1')).toBe(false);
      expect(emit).not.toHaveBeenCalled();
    },
  );

  it('on a WAITING room removes the player and emits player-left as before', async () => {
    const { gateway, roomService, emit, socket, afterLeave, playerRooms } = make();
    playerRooms().set('s1', { roomCode: 'ROOM', playerId: 'p1' });

    const result = await gateway.leaveRoom(dto, socket as never);

    expect(roomService.leaveRoom).toHaveBeenCalledWith({ roomId: ROOM_ID, userId: 'p1' });
    expect(result).toBe(afterLeave);
    expect(socket.leave).toHaveBeenCalledWith('ROOM');
    expect(playerRooms().has('s1')).toBe(false);
    expect(emit).toHaveBeenCalledWith('player-left', {
      playerId: 'p1',
      totalPlayers: 1,
      players: [{ id: 'host', name: 'Host' }],
    });
  });

  it('returns { error } when the room does not exist', async () => {
    const { gateway, roomService, emit, socket } = make();
    roomService.leaveRoom.mockRejectedValue(new NotFoundException('Sala no encontrada'));

    await expect(gateway.leaveRoom(dto, socket as never)).resolves.toEqual({ error: 'Sala no encontrada' });
    expect(emit).not.toHaveBeenCalled();
  });
});
