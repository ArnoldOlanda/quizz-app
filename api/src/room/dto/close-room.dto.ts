import { IsUUID, IsString } from 'class-validator';

export class CloseRoomDto {
  @IsString()
  roomCode: string;

  @IsUUID('4')
  hostId: string;
}
