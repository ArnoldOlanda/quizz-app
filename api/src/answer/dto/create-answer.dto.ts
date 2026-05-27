import { IsUUID, IsEnum, IsInt, Min, IsBoolean } from 'class-validator';
import { Answer as AnswerEnum } from '../../question/enums/answer.enum';

export class CreateAnswerDto {
  @IsUUID('4')
  gameId: string;

  @IsUUID('4')
  questionId: string;

  @IsUUID('4')
  userId: string;

  @IsEnum(AnswerEnum)
  answer: AnswerEnum;

  @IsBoolean()
  isCorrect: boolean;

  @IsInt()
  @Min(0)
  responseTime: number;
}
