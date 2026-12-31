import { RoomService } from 'src/room/room.service';
import { RoomStatus } from 'src/room/enums/roomStatus.enum';

const HOST = { id: 'host-1', name: 'Ada' };
const GUEST = { id: 'guest-1', name: 'Beto' };

function makeService(players: Array<{ id: string; name: string }>) {
  const room = { id: 'room-1', roomCode: 'ABCD1234', status: RoomStatus.WAITING, players: [...players] };
  const roomRepository = {
    findOne: jest.fn().mockResolvedValue(room),
    save: jest.fn().mockImplementation(async (saved) => saved),
  };
  const userRepository = {
    findOne: jest.fn().mockImplementation(async ({ where }) => [HOST, GUEST].find((u) => u.id === where.id)),
  };
  const service = new RoomService(roomRepository as never, userRepository as never, {} as never);
  return { service, room, roomRepository };
}

describe('RoomService.joinRoom membership', () => {
  it('adds a player who is not in the room yet', async () => {
    const { service, roomRepository } = makeService([HOST]);

    const room = await service.joinRoom({ roomId: 'room-1', userId: GUEST.id });

    expect(room.players.map((p) => p.id)).toEqual(['host-1', 'guest-1']);
    expect(roomRepository.save).toHaveBeenCalledTimes(1);
  });

  it('does not list the same player twice when they join again', async () => {
    const { service, roomRepository } = makeService([HOST]);

    const room = await service.joinRoom({ roomId: 'room-1', userId: HOST.id });

    expect(room.players.map((p) => p.id)).toEqual(['host-1']);
    expect(roomRepository.save).not.toHaveBeenCalled();
  });
});
