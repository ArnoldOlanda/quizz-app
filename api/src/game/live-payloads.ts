/**
 * Payloads broadcast while a game is running. Correctness and scores are
 * revealed only at the end of the game (`game-ended`), so everything sent
 * mid-game is stripped down to what the client needs to advance.
 */

export interface LeaderboardLike {
  playerId: string;
  playerName: string;
  rank: number;
}

export interface LeaderboardPosition {
  playerId: string;
  playerName: string;
  rank: number;
}

/** `question-ended`: only the number, so the client can close the input. */
export function toQuestionEndedPayload(questionNumber: number) {
  return { questionNumber };
}

/** Intermediate leaderboard: positions only, no points or correct counts. */
export function toPositionsLeaderboard(
  leaderboard: LeaderboardLike[],
): LeaderboardPosition[] {
  return leaderboard.map(({ playerId, playerName, rank }) => ({
    playerId,
    playerName,
    rank,
  }));
}

/** `game-state-sync` (reconnect): progress and positions, no running score. */
export function toGameStateSyncPayload(state: {
  currentQuestion: number;
  totalQuestions: number;
  yourScore?: number;
  leaderboard: LeaderboardLike[];
}) {
  return {
    currentQuestion: state.currentQuestion,
    totalQuestions: state.totalQuestions,
    leaderboard: toPositionsLeaderboard(state.leaderboard),
  };
}
