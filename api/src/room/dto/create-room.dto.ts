import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { RoomStatus } from '../enums/roomStatus.enum';

export class CreateRoomDto {

  @IsOptional()
  @IsUUID('4')
  id?: string;

  @IsOptional()
  @IsEnum(RoomStatus)
  status?: RoomStatus;

  @IsOptional()
  @IsUUID('4')
  hostId?: string | null;

  @IsOptional()
  @IsUUID('4')
  quizId?: string | null;
}
