import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WsException,
} from '@nestjs/websockets';
import { RoomService } from './room.service';
import { JoinRoomDto } from './dto/join-room.dto';
import { Server, Socket } from 'socket.io';
import { CreateGameDto } from 'src/game/dto/create-game.dto';
import { GameService } from 'src/game/game.service';
import { CloseRoomDto } from './dto/close-room.dto';
import { Logger } from '@nestjs/common';
import { WsAuthService } from 'src/auth/ws/ws-auth.service';
import { getSocketUser } from 'src/auth/ws/socket-user';

@WebSocketGateway()
export class RoomGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RoomGateway.name);

  // Track connected players and their rooms
  private playerRooms = new Map<string, { roomCode: string; playerId: string }>();

  constructor(
    private readonly roomService: RoomService,
    private readonly gameService: GameService,
    private readonly wsAuth: WsAuthService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      if (await this.wsAuth.authenticate(client)) return;
    } catch (error) {
      this.logger.warn(`Socket auth failed: ${(error as Error).message}`);
    }
    client.disconnect(true);
  }

  private requireUserId(socket: Socket): string {
    const user = getSocketUser(socket);
    if (!user) throw new WsException('Unauthorized');
    return user.id;
  }

  private assertHost(hostId: string | null | undefined, userId: string) {
    if (!hostId || hostId !== userId) {
      throw new WsException('Only the host can do this');
    }
  }

  @SubscribeMessage('join-room')
  async joinRoom(
    @MessageBody() joinRoomDto: JoinRoomDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = this.requireUserId(socket);
    const room = await this.roomService.joinRoom({ roomId: joinRoomDto.roomId, userId });

    // Track player connection
    this.playerRooms.set(socket.id, {
      roomCode: room.roomCode,
      playerId: userId,
    });

    // Add player to socket room
    socket.join(room.roomCode);

    // Notify all players in the room
    this.server.to(room.roomCode).emit('player-joined', {
      player: room.players.find((p) => p.id === userId),
      totalPlayers: room.players.length,
      players: room.players.map((p) => ({ id: p.id, name: p.name })),
    });

    return room;
  }

  @SubscribeMessage('leave-room')
  async leaveRoom(
    @MessageBody() joinRoomDto: JoinRoomDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = this.requireUserId(socket);
    const room = await this.roomService.leaveRoom({ roomId: joinRoomDto.roomId, userId });

    // Remove player from tracking
    this.playerRooms.delete(socket.id);

    // Remove player from socket room
    socket.leave(room.roomCode);

    // Notify remaining players
    this.server.to(room.roomCode).emit('player-left', {
      playerId: userId,
      totalPlayers: room.players.length,
      players: room.players.map((p) => ({ id: p.id, name: p.name })),
    });

    return room;
  }

  @SubscribeMessage('select-quiz')
  async selectQuiz(
    @MessageBody() selectQuizDto: CreateGameDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const userId = this.requireUserId(socket);
    this.assertHost(await this.gameService.getHostIdOfRoom(selectQuizDto.roomId), userId);

    const result = await this.gameService.create(selectQuizDto);

    // Notify all players that a quiz was selected
    this.server.to(result.room.roomCode).emit('quiz-selected', {
      quiz: {
        id: result.quiz.id,
        name: result.quiz.name,
        difficulty: result.quiz.difficulty,
        totalQuestions: result.quiz.questions?.length || 0,
      },
      game: {
        id: result.id,
      },
    });

    return result;
  }

  @SubscribeMessage('close-room')
  async closeRoom(
    @MessageBody() closeRoomDto: CloseRoomDto,
    @ConnectedSocket() socket: Socket,
  ) {
    const { roomCode } = closeRoomDto;
    const userId = this.requireUserId(socket);
    const room = await this.roomService.findByCode(roomCode);
    this.assertHost(room.host?.id, userId);

    // Notify all players that the room is closing
    this.server.to(roomCode).emit('room-closed', {
      roomCode,
      reason: 'host_closed',
      message: 'The host has closed the room',
    });

    // Remove all players from the room
    const socketsInRoom = await this.server.in(roomCode).fetchSockets();
    for (const socketInRoom of socketsInRoom) {
      socketInRoom.leave(roomCode);
      this.playerRooms.delete(socketInRoom.id);
    }

    return { success: true, roomCode };
  }

  handleDisconnect(client: Socket) {
    const playerInfo = this.playerRooms.get(client.id);

    if (playerInfo) {
      this.logger.log(
        `Player ${playerInfo.playerId} disconnected from room ${playerInfo.roomCode}`,
      );

      // Notify other players about the disconnection
      this.server.to(playerInfo.roomCode).emit('player-disconnected', {
        playerId: playerInfo.playerId,
        message: 'A player has disconnected',
      });

      // Clean up tracking
      this.playerRooms.delete(client.id);
    }
  }
}
