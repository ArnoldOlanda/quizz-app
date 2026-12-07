import { ForbiddenException } from '@nestjs/common';
import {
  AnswerController,
  MAX_HISTORY_PAGE_SIZE,
} from 'src/answer/answer.controller';
import { AnswerService } from 'src/answer/answer.service';

describe('AnswerController', () => {
  let service: jest.Mocked<
    Pick<
      AnswerService,
      | 'assertParticipant'
      | 'getGameResults'
      | 'findByGame'
      | 'findByGameAndPlayer'
      | 'getPlayerStatistics'
      | 'getPlayerGames'
    >
  >;
  let controller: AnswerController;

  beforeEach(() => {
    service = {
      assertParticipant: jest.fn().mockResolvedValue(undefined),
      getGameResults: jest.fn().mockResolvedValue({ gameId: 'g1' }),
      findByGame: jest.fn().mockResolvedValue([]),
      findByGameAndPlayer: jest.fn().mockResolvedValue([]),
      getPlayerStatistics: jest.fn().mockResolvedValue({ totalGames: 3 }),
      getPlayerGames: jest.fn().mockResolvedValue({ items: [] }),
    };
    controller = new AnswerController(service as unknown as AnswerService);
  });

  it('reads the statistics of the signed-in user', async () => {
    await expect(controller.getMyStatistics('u1')).resolves.toEqual({
      totalGames: 3,
    });
    expect(service.getPlayerStatistics).toHaveBeenCalledWith('u1');
  });

  it('reads the history of the signed-in user with the given page', async () => {
    await controller.getMyGames('u1', 2, 5);

    expect(service.getPlayerGames).toHaveBeenCalledWith('u1', 2, 5);
  });

  it('clamps the page and the page size of the history', async () => {
    await controller.getMyGames('u1', 0, 10_000);

    expect(service.getPlayerGames).toHaveBeenCalledWith(
      'u1',
      1,
      MAX_HISTORY_PAGE_SIZE,
    );
  });

  it('serves the results to a participant', async () => {
    await expect(controller.getGameResults('g1', 'u1')).resolves.toEqual({
      gameId: 'g1',
    });
    expect(service.assertParticipant).toHaveBeenCalledWith('g1', 'u1');
  });

  it.each([
    ['results', (c: AnswerController) => c.getGameResults('g1', 'x')],
    ['answers', (c: AnswerController) => c.getGameAnswers('g1', 'x')],
    [
      'player answers',
      (c: AnswerController) => c.getGamePlayerAnswers('g1', 'u1', 'x'),
    ],
  ])('refuses the %s of a game to a non-participant', async (_n, call) => {
    service.assertParticipant.mockRejectedValue(new ForbiddenException());

    await expect(call(controller)).rejects.toThrow(ForbiddenException);
    expect(service.getGameResults).not.toHaveBeenCalled();
    expect(service.findByGame).not.toHaveBeenCalled();
    expect(service.findByGameAndPlayer).not.toHaveBeenCalled();
  });
});
