export class AnswerStatisticsDto {
  totalGames: number;
  totalAnswers: number;
  correctAnswers: number;
  incorrectAnswers: number;
  accuracy: number; // Percentage
  averageScore: number;
  averageResponseTime: number; // In seconds
  fastestResponse: number;
  slowestResponse: number;
}
