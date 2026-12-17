import { Controller, Post, Body } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Auth } from '../auth/decorators/auth.decorator';
import { AiService } from './ai.service';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';

@Auth()
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  // Each call spends paid model tokens, so it gets a tighter limit than the API default.
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('generate-questions')
  generateQuestions(@Body() generateQuestionsDto: GenerateQuestionsDto) {
    return this.aiService.generateQuestions(
      generateQuestionsDto.topic,
      generateQuestionsDto.count,
      generateQuestionsDto.difficulty,
      generateQuestionsDto.description,
    );
  }
}
