import { IsUUID } from "class-validator";

export class JoinRoomDto {
    @IsUUID('4')
    roomId: string;

    @IsUUID('4')
    userId: string;

    // Alias for userId to support both naming conventions
    get playerId(): string {
        return this.userId;
    }

    set playerId(value: string) {
        this.userId = value;
    }
}