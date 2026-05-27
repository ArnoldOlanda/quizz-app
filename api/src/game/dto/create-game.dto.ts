import { IsNotEmpty, IsUUID } from "class-validator";

export class CreateGameDto {

    @IsNotEmpty()
    @IsUUID('4')
    roomId: string;

    @IsNotEmpty()
    @IsUUID('4')
    quizId: string;
}
