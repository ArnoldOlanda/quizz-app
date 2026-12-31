import { BadRequestException } from '@nestjs/common';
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

function make(room = makeRoom(), liveSocketUserIds: string[] = []) {
  const afterLeave = { ...room, players: room.players.filter((p) => p.id !== 'p1') };
  const roomService = {
    findByCode: jest.fn().mockResolvedValue(room),
    leaveRoom: jest.fn().mockResolvedValue(afterLeave),
  };
  const gateway = new RoomGateway(roomService as never, {} as never, {} as never);
  const emit = jest.fn();
  const fetchSockets = jest
    .fn()
    .mockResolvedValue(liveSocketUserIds.map((id) => ({ data: { user: { id } } })));
  gateway.server = {
    to: jest.fn().mockReturnValue({ emit }),
    in: jest.fn().mockReturnValue({ fetchSockets }),
  } as never;
  const track = (socketId: string, playerId: string) =>
    (gateway as never as { playerRooms: Map<string, unknown> }).playerRooms.set(socketId, {
      roomCode: 'ROOM',
      playerId,
    });
  return { gateway, roomService, emit, track };
}

const sock = (id: string) => ({ id }) as never;

describe('RoomGateway handleDisconnect', () => {
  it('removes a non-host player from a WAITING room and emits player-left', async () => {
    const { gateway, roomService, emit, track } = make();
    track('s1', 'p1');

    await gateway.handleDisconnect(sock('s1'));

    expect(roomService.findByCode).toHaveBeenCalledWith('ROOM');
    expect(roomService.leaveRoom).toHaveBeenCalledWith({ roomId: ROOM_ID, userId: 'p1' });
    expect(emit).toHaveBeenCalledWith('player-disconnected', expect.objectContaining({ playerId: 'p1' }));
    expect(emit).toHaveBeenCalledWith('player-left', {
      playerId: 'p1',
      totalPlayers: 1,
      players: [{ id: 'host', name: 'Host' }],
    });
  });

  it('keeps a player who already came back on a new socket', async () => {
    const { gateway, roomService, emit, track } = make(makeRoom(), ['p1']);
    track('old-socket', 'p1');

    await gateway.handleDisconnect(sock('old-socket'));

    expect(roomService.leaveRoom).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalledWith('player-left', expect.anything());
  });

  it('still removes a player when only other people are connected', async () => {
    const { gateway, roomService, emit, track } = make(makeRoom(), ['host']);
    track('s1', 'p1');

    await gateway.handleDisconnect(sock('s1'));

    expect(roomService.leaveRoom).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith('player-left', expect.objectContaining({ playerId: 'p1' }));
  });

  it('never removes the host', async () => {
    const { gateway, roomService, emit, track } = make();
    track('s1', 'host');

    await gateway.handleDisconnect(sock('s1'));

    expect(roomService.leaveRoom).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalledWith('player-left', expect.anything());
  });

  it('does not touch a room that is not WAITING and does not throw', async () => {
    const { gateway, roomService, emit, track } = make(makeRoom({ status: RoomStatus.IN_PROGRESS }));
    track('s1', 'p1');

    await expect(gateway.handleDisconnect(sock('s1'))).resolves.toBeUndefined();

    expect(roomService.leaveRoom).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalledWith('player-left', expect.anything());
  });

  it('swallows a BadRequest from the service (room started meanwhile)', async () => {
    const { gateway, roomService, emit, track } = make();
    roomService.leaveRoom.mockRejectedValue(new BadRequestException('x'));
    track('s1', 'p1');

    await expect(gateway.handleDisconnect(sock('s1'))).resolves.toBeUndefined();
    expect(emit).not.toHaveBeenCalledWith('player-left', expect.anything());
  });

  it('emits no duplicate when the user is already out of the room', async () => {
    const room = makeRoom({ players: [{ id: 'host', name: 'Host' }] });
    const { gateway, roomService, emit, track } = make(room);
    track('s1', 'p1');
    track('s2', 'p1');

    await gateway.handleDisconnect(sock('s1'));
    await gateway.handleDisconnect(sock('s2'));

    expect(roomService.leaveRoom).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalledWith('player-left', expect.anything());
  });

  it('does not throw when the repository fails', async () => {
    const { gateway, roomService, track } = make();
    roomService.findByCode.mockRejectedValue(new Error('db down'));
    track('s1', 'p1');

    await expect(gateway.handleDisconnect(sock('s1'))).resolves.toBeUndefined();
  });

  it('ignores sockets that were never in a room', async () => {
    const { gateway, roomService } = make();
    await gateway.handleDisconnect(sock('unknown'));
    expect(roomService.findByCode).not.toHaveBeenCalled();
  });
});
