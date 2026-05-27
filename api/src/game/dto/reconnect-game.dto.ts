import { IsUUID } from 'class-validator';

export class ReconnectGameDto {
  @IsUUID('4')
  gameId: string;

  @IsUUID('4')
  playerId: string;
}
