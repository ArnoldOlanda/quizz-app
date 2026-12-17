import { IsString } from 'class-validator';

export class CloseRoomDto {
  @IsString()
  roomCode: string;
}
