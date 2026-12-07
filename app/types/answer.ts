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
