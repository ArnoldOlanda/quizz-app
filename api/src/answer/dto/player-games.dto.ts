/** One game of a player's personal history. */
export class PlayerGameSummaryDto {
  gameId: string;
  quizName: string;
  endedAt: Date | null;
  rank: number;
  totalPlayers: number;
  points: number;
  correctAnswers: number;
  totalQuestions: number;
}

export class PlayerGamesPageDto {
  items: PlayerGameSummaryDto[];
  total: number;
  page: number;
  limit: number;
}
