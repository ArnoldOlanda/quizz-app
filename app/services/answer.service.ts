import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib';
import type { ApiResponse, GameResults } from '@/types';

export const answerService = {
  /** Final results of a game, with every player's answers. */
  async getGameResults(gameId: string): Promise<GameResults> {
    const response = await api.get<ApiResponse<GameResults>>(
      `/answers/game/${gameId}/results`
    );
    return response.data.data;
  },
};

const GAME_RESULTS_KEY = 'game-results';

export const useGameResults = (gameId: string | null) => {
  return useQuery({
    queryKey: [GAME_RESULTS_KEY, gameId],
    queryFn: () => answerService.getGameResults(gameId as string),
    enabled: !!gameId,
  });
};
