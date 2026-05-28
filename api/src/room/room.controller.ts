import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { RoomService } from './room.service';
import { CreateRoomDto } from './dto/create-room.dto';

@Controller('room')
export class RoomController {

    constructor(private readonly roomService: RoomService){}

    @Post()
    create(
        @Body() body: CreateRoomDto
    ){
        return this.roomService.create(body);
    }

    @Get('code/:roomCode')
    findByCode(@Param('roomCode') roomCode: string) {
        return this.roomService.findByCode(roomCode);
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.roomService.findOne(id);
    }
}
