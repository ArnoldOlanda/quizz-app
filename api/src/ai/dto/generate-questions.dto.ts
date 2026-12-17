import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsEnum,
  MaxLength,
} from 'class-validator';
import { Difficulty } from '../../quiz/enums/difficulty.enum';

export class GenerateQuestionsDto {
  @ApiProperty({
    description: 'Topic to generate questions about',
    example: 'Capitales del mundo',
  })
  @IsString()
  @IsNotEmpty()
  topic: string;

  @ApiProperty({
    description: 'Detailed description of what the quiz should cover',
    example: 'Capitales de Europa y Asia, con foco en las menos conocidas',
    required: false,
    maxLength: 500,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    description: 'Number of questions to generate',
    example: 5,
    minimum: 1,
    maximum: 20,
  })
  @IsNumber()
  @Min(1)
  @Max(20)
  count: number;

  @ApiProperty({
    description: 'Difficulty level',
    enum: Difficulty,
    required: false,
  })
  @IsEnum(Difficulty)
  @IsOptional()
  difficulty?: Difficulty;
}
