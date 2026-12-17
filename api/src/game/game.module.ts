import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameService } from './game.service';
import { GameGateway } from './game.gateway';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { Room } from 'src/room/entities/room.entity';
import { Game } from './entities/game.entity';
import { AnswerModule } from 'src/answer/answer.module';
import { WsAuthModule } from 'src/auth/ws/ws-auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Game, Room, Quiz]),
    AnswerModule,
    WsAuthModule,
  ],
  providers: [GameGateway, GameService],
})
export class GameModule {}
