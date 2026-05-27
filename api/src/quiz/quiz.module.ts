import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizService } from './quiz.service';
import { QuizController } from './quiz.controller';
import { QuizCategoryService } from './quizCategory.service';
import { QuizCategoryController } from './quizCategory.controller';
import { Quiz } from './entities/quiz.entity';
import { QuizCategory } from './entities/quizCategory.entity';
import { User } from '../users/entities/user.entity';
import { Question } from '../question/entities/question.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Quiz, QuizCategory, User, Question])],
  controllers: [QuizController, QuizCategoryController],
  providers: [QuizService, QuizCategoryService],
  exports: [QuizService, QuizCategoryService],
})
export class QuizModule {}
