import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomService } from './room.service';
import { RoomGateway } from './room.gateway';
import { RoomController } from './room.controller';
import { Room } from './entities/room.entity';
import { User } from '../users/entities/user.entity';
import { GameService } from 'src/game/game.service';
import { Game } from 'src/game/entities/game.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { WsAuthModule } from 'src/auth/ws/ws-auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Game, Room, User, Quiz]), WsAuthModule],
  providers: [RoomGateway, RoomService, GameService],
  controllers: [RoomController],
})
export class RoomModule {}
