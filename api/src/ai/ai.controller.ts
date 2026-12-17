import { Controller, Post, Body } from '@nestjs/common';
import { AiService } from './ai.service';
import { GenerateQuestionsDto } from './dto/generate-questions.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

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
