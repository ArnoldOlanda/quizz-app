jest.mock('@/lib', () => ({
  api: {
    get: jest.fn(),
  },
}));

import { api } from '@/lib';
import { answerService } from '../answer.service';
import type {
  GameResults,
  PlayerGamesPage,
  PlayerStatistics,
} from '@/types';

const mockedApi = jest.mocked(api);

describe('answerService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getGameResults', () => {
    it('GETs /answers/game/:gameId/results and returns the unwrapped results', async () => {
      const results = { gameId: 'g1', players: [] } as unknown as GameResults;
      mockedApi.get.mockResolvedValueOnce({ data: { data: results } } as never);

      const result = await answerService.getGameResults('g1');

      expect(mockedApi.get).toHaveBeenCalledWith('/answers/game/g1/results');
      expect(result).toBe(results);
    });

    it('propagates a request failure', async () => {
      mockedApi.get.mockRejectedValueOnce(new Error('network'));

      await expect(answerService.getGameResults('g1')).rejects.toThrow('network');
    });
  });

  describe('getMyStatistics', () => {
    it('GETs /answers/me/statistics and returns the unwrapped statistics', async () => {
      const stats = { totalGames: 4 } as PlayerStatistics;
      mockedApi.get.mockResolvedValueOnce({ data: { data: stats } } as never);

      const result = await answerService.getMyStatistics();

      expect(mockedApi.get).toHaveBeenCalledWith('/answers/me/statistics');
      expect(result).toBe(stats);
    });

    it('propagates a request failure', async () => {
      mockedApi.get.mockRejectedValueOnce(new Error('network'));

      await expect(answerService.getMyStatistics()).rejects.toThrow('network');
    });
  });

  describe('getMyGames', () => {
    it('GETs /answers/me/games with the page and the page size', async () => {
      const page = { items: [], total: 0, page: 2, limit: 10 } as PlayerGamesPage;
      mockedApi.get.mockResolvedValueOnce({ data: { data: page } } as never);

      const result = await answerService.getMyGames(2, 10);

      expect(mockedApi.get).toHaveBeenCalledWith('/answers/me/games', {
        params: { page: 2, limit: 10 },
      });
      expect(result).toBe(page);
    });

    it('propagates a request failure', async () => {
      mockedApi.get.mockRejectedValueOnce(new Error('network'));

      await expect(answerService.getMyGames(1, 10)).rejects.toThrow('network');
    });
  });
});
