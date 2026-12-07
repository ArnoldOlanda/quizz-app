jest.mock('@/lib', () => ({
  api: {
    get: jest.fn(),
  },
}));

import { api } from '@/lib';
import { answerService } from '../answer.service';
import type { GameResults } from '@/types';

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
});
