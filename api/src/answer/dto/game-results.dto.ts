export class GameResultsDto {
  gameId: string;
  quizName: string;
  totalQuestions: number;
  startedAt: Date;
  endedAt: Date;
  players: PlayerResultDto[];
}

export class PlayerResultDto {
  playerId: string;
  playerName: string;
  totalAnswers: number;
  correctAnswers: number;
  incorrectAnswers: number;
  totalPoints: number;
  accuracy: number;
  averageResponseTime: number;
  rank: number;
  answers: AnswerDetailDto[];
}

export class AnswerDetailDto {
  questionId: string;
  questionText: string;
  playerAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  responseTime: number;
  pointsEarned: number;
}
