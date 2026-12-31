import { NotFoundException } from '@nestjs/common';
import { GameService } from './game.service';
import { RoomStatus } from 'src/room/enums/roomStatus.enum';

function make(game: unknown) {
  const gameRepository = {
    findOne: jest.fn().mockResolvedValue(game),
    save: jest.fn().mockImplementation((g: unknown) => Promise.resolve(g)),
  };
  const roomRepository = {
    save: jest.fn().mockImplementation((r: unknown) => Promise.resolve(r)),
  };
  const service = new GameService(gameRepository as never, roomRepository as never, {} as never);
  return { service, gameRepository, roomRepository };
}

const makeGame = () => ({ id: 'g1', room: { id: 'r1', status: RoomStatus.WAITING }, startedAt: null });

describe('GameService room status persistence', () => {
  it('startGame persists IN_PROGRESS through the room repository and returns the saved game', async () => {
    const game = makeGame();
    const { service, gameRepository, roomRepository } = make(game);

    const result = await service.startGame('g1');

    expect(roomRepository.save).toHaveBeenCalledTimes(1);
    expect(roomRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'r1', status: RoomStatus.IN_PROGRESS }),
    );
    expect(gameRepository.save).toHaveBeenCalledWith(game);
    expect(result).toBe(game);
    expect(result.room.status).toBe(RoomStatus.IN_PROGRESS);
    expect(result.startedAt).toBeInstanceOf(Date);
  });

  it('endGame persists FINISHED through the room repository and returns the saved game', async () => {
    const game = { ...makeGame(), endedAt: null };
    const { service, gameRepository, roomRepository } = make(game);

    const result = await service.endGame('g1');

    expect(roomRepository.save).toHaveBeenCalledTimes(1);
    expect(roomRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'r1', status: RoomStatus.FINISHED }),
    );
    expect(gameRepository.save).toHaveBeenCalledWith(game);
    expect(result).toBe(game);
    expect(result.endedAt).toBeInstanceOf(Date);
  });

  it.each(['startGame', 'endGame'] as const)('%s throws NotFound and saves nothing for a missing game', async (method) => {
    const { service, gameRepository, roomRepository } = make(null);

    await expect(service[method]('nope')).rejects.toBeInstanceOf(NotFoundException);

    expect(roomRepository.save).not.toHaveBeenCalled();
    expect(gameRepository.save).not.toHaveBeenCalled();
  });
});
