import { IsUUID } from "class-validator";

// The caller's identity comes from the authenticated socket, never from the payload.
export class JoinRoomDto {
    @IsUUID('4')
    roomId: string;
}
