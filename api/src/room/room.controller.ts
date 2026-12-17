import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RoomService } from './room.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { Auth } from '../auth/decorators/auth.decorator';
import { User } from '../auth/decorators/user.decorator';

@ApiBearerAuth()
@Auth()
@Controller('room')
export class RoomController {

    constructor(private readonly roomService: RoomService){}

    @Post()
    create(
        @Body() body: CreateRoomDto,
        @User('id') userId: string,
    ){
        return this.roomService.create(body, userId);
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
