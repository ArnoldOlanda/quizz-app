import { IsUUID, IsEnum, IsInt, Min } from 'class-validator';
import { Answer } from 'src/question/enums/answer.enum';

export class SubmitAnswerDto {
  @IsUUID('4')
  gameId: string;

  @IsUUID('4')
  questionId: string;

  @IsUUID('4')
  playerId: string;

  @IsEnum(Answer)
  selectedOption: Answer;

  @IsInt()
  @Min(0)
  timeElapsed: number;
}
