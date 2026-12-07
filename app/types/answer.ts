/** One answer of a player, as the results endpoint reports it. */
export interface AnswerDetail {
  questionId: string;
  questionText: string;
  /** Option letter the player picked. */
  playerAnswer: string;
  /** Option letter of the correct answer. */
  correctAnswer: string;
  isCorrect: boolean;
  responseTime: number;
  pointsEarned: number;
}

export interface PlayerResult {
  playerId: string;
  playerName: string;
  totalAnswers: number;
  correctAnswers: number;
  incorrectAnswers: number;
  totalPoints: number;
  accuracy: number;
  averageResponseTime: number;
  rank: number;
  answers: AnswerDetail[];
}

export interface GameResults {
  gameId: string;
  quizName: string;
  totalQuestions: number;
  startedAt: string;
  endedAt: string;
  players: PlayerResult[];
}

/** The signed-in player's figures across every game. */
export interface PlayerStatistics {
  totalGames: number;
  totalAnswers: number;
  correctAnswers: number;
  incorrectAnswers: number;
  /** Percentage, 0-100. */
  accuracy: number;
  /** Average of the points earned per game. */
  averageScore: number;
  /** Milliseconds. */
  averageResponseTime: number;
  fastestResponse: number;
  slowestResponse: number;
}

/** One game of the personal history. */
export interface PlayerGameSummary {
  gameId: string;
  quizName: string;
  endedAt: string | null;
  rank: number;
  totalPlayers: number;
  points: number;
  correctAnswers: number;
  totalQuestions: number;
}

export interface PlayerGamesPage {
  items: PlayerGameSummary[];
  total: number;
  page: number;
  limit: number;
}
