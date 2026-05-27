import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Answer } from '../enums/answer.enum';

export class CreateQuestionDto {
  @ApiProperty({
    description: 'The question text',
    example: 'What is the capital of France?',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  question: string;

  @ApiProperty({
    description: 'Option A',
    example: 'Paris',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  optionA: string;

  @ApiProperty({
    description: 'Option B',
    example: 'London',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  optionB: string;

  @ApiProperty({
    description: 'Option C',
    example: 'Berlin',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  optionC: string;

  @ApiProperty({
    description: 'Option D',
    example: 'Madrid',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  optionD: string;

  @ApiProperty({
    description: 'The correct answer',
    enum: Answer,
    example: Answer.A,
  })
  @IsEnum(Answer)
  @IsNotEmpty()
  answer: Answer;

  @ApiProperty({
    description: 'Quiz ID this question belongs to',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  quizId: string;
}
