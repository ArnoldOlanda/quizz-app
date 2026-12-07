jest.mock('@/lib', () => ({
  api: {
    get: jest.fn(),
  },
}));

import { api } from '@/lib';
import { answerService, nextHistoryPage } from '../answer.service';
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

  describe('nextHistoryPage', () => {
    const page = (n: number, total: number) =>
      ({ items: [], total, page: n, limit: 10 }) as PlayerGamesPage;

    it('asks for the following page while games remain', () => {
      expect(nextHistoryPage(page(1, 25))).toBe(2);
      expect(nextHistoryPage(page(2, 25))).toBe(3);
    });

    it('stops at the last page', () => {
      expect(nextHistoryPage(page(3, 25))).toBeUndefined();
      expect(nextHistoryPage(page(1, 10))).toBeUndefined();
      expect(nextHistoryPage(page(1, 0))).toBeUndefined();
    });
  });
});
