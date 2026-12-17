import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { QuestionService } from './question.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { User } from '../auth/decorators/user.decorator';
import type { OwnershipActor } from '../quiz/quiz-ownership';

@ApiBearerAuth()
@Auth()
@Controller('question')
export class QuestionController {
  constructor(private readonly questionService: QuestionService) {}

  @Post()
  create(
    @Body() createQuestionDto: CreateQuestionDto,
    @User() user: OwnershipActor,
  ) {
    return this.questionService.create(createQuestionDto, user);
  }

  @Get()
  findAll(@Query('quizId') quizId?: string) {
    return this.questionService.findAll(quizId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.questionService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateQuestionDto: UpdateQuestionDto,
    @User() user: OwnershipActor,
  ) {
    return this.questionService.update(id, updateQuestionDto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @User() user: OwnershipActor) {
    return this.questionService.remove(id, user);
  }
}
