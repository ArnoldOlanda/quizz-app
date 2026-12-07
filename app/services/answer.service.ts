import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api } from '@/lib';
import type {
  ApiResponse,
  GameResults,
  PlayerGamesPage,
  PlayerStatistics,
} from '@/types';

export const answerService = {
  /** Final results of a game, with every player's answers. */
  async getGameResults(gameId: string): Promise<GameResults> {
    const response = await api.get<ApiResponse<GameResults>>(
      `/answers/game/${gameId}/results`
    );
    return response.data.data;
  },

  /** Figures of the signed-in player across every game. */
  async getMyStatistics(): Promise<PlayerStatistics> {
    const response = await api.get<ApiResponse<PlayerStatistics>>(
      '/answers/me/statistics'
    );
    return response.data.data;
  },

  /** One page of the signed-in player's game history, newest first. */
  async getMyGames(page: number, limit: number): Promise<PlayerGamesPage> {
    const response = await api.get<ApiResponse<PlayerGamesPage>>(
      '/answers/me/games',
      { params: { page, limit } }
    );
    return response.data.data;
  },
};

const GAME_RESULTS_KEY = 'game-results';
const MY_STATISTICS_KEY = 'my-statistics';
const MY_GAMES_KEY = 'my-games';
const HISTORY_PAGE_SIZE = 10;

export const useGameResults = (gameId: string | null) => {
  return useQuery({
    queryKey: [GAME_RESULTS_KEY, gameId],
    queryFn: () => answerService.getGameResults(gameId as string),
    enabled: !!gameId,
  });
};

export const useMyStatistics = () => {
  return useQuery({
    queryKey: [MY_STATISTICS_KEY],
    queryFn: () => answerService.getMyStatistics(),
  });
};

/** Page number to ask for after `last`, or undefined when it was the last. */
export const nextHistoryPage = (last: PlayerGamesPage): number | undefined =>
  last.page * last.limit < last.total ? last.page + 1 : undefined;

export const useMyGames = () => {
  return useInfiniteQuery({
    queryKey: [MY_GAMES_KEY],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      answerService.getMyGames(pageParam, HISTORY_PAGE_SIZE),
    getNextPageParam: nextHistoryPage,
  });
};
