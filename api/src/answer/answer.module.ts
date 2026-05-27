import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnswerService } from './answer.service';
import { AnswerGateway } from './answer.gateway';
import { AnswerController } from './answer.controller';
import { Answer } from './entities/answer.entity';
import { Game } from '../game/entities/game.entity';
import { Question } from '../question/entities/question.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Answer, Game, Question, User])],
  controllers: [AnswerController],
  providers: [AnswerGateway, AnswerService],
  exports: [AnswerService],
})
export class AnswerModule {}
