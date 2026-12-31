import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayDisconnect,
  WsException,
} from '@nestjs/websockets';
import { RoomService } from './room.service';
import { RoomStatus } from './enums/roomStatus.enum';
import { JoinRoomDto } from './dto/join-room.dto';
import { Server, Socket } from 'socket.io';
import { CreateGameDto } from 'src/game/dto/create-game.dto';
import { GameService } from 'src/game/game.service';
import { CloseRoomDto } from './dto/close-room.dto';
import { BadRequestException, HttpException, Logger } from '@nestjs/common';
import { WsAuthService } from 'src/auth/ws/ws-auth.service';
import { getSocketUser } from 'src/auth/ws/socket-user';

@WebSocketGateway()
export class RoomGateway implements OnGatewayInit, OnGatewayDisconnect {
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

  afterInit(server: Server) {
    this.wsAuth.attach(server);
  }

  private requireUserId(socket: Socket): string {
    const user = getSocketUser(socket);
    if (!user) throw new WsException('Unauthorized');
    return user.id;
  }

  private ackError(error: unknown): never {
    if (error instanceof HttpException) return { error: error.message } as never;
    throw error;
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
    let room: Awaited<ReturnType<RoomService['joinRoom']>>;
    try {
      room = await this.roomService.joinRoom({ roomId: joinRoomDto.roomId, userId });
    } catch (error) {
      // Throwing sends no ack and the app's emit() would hang: answer with { error }.
      return this.ackError(error);
    }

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
    let room: Awaited<ReturnType<RoomService['leaveRoom']>>;
    try {
      room = await this.roomService.leaveRoom({ roomId: joinRoomDto.roomId, userId });
    } catch (error) {
      if (!(error instanceof BadRequestException)) return this.ackError(error);
      try {
        // Started/finished game: the roster must not change, just drop the socket.
        // Only for a member of a room that already left WAITING; any other
        // rejection (or a caller outside the room) keeps its original error.
        const current = await this.roomService.findOne(joinRoomDto.roomId);
        const isMember = current.players.some((p) => p.id === userId);
        if (current.status === RoomStatus.WAITING || !isMember) return this.ackError(error);
        this.playerRooms.delete(socket.id);
        socket.leave(current.roomCode);
        return current;
      } catch (lookupError) {
        return this.ackError(lookupError);
      }
    }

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

  handleDisconnect(client: Socket): Promise<void> | void {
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

      // Never rejects: a failure here must not become an unhandled rejection.
      return this.removeDisconnectedPlayer(playerInfo.roomCode, playerInfo.playerId);
    }
  }

  private async hasLiveSocket(roomCode: string, playerId: string): Promise<boolean> {
    const sockets = await this.server.in(roomCode).fetchSockets();
    return sockets.some(
      (live) => (live.data as { user?: { id?: string } } | undefined)?.user?.id === playerId,
    );
  }

  /**
   * A player who drops while the room is still WAITING is removed right away so
   * the host never starts a game with a ghost. The host is never removed and a
   * room that already started is never touched (players there use reconnect-to-game).
   * Idempotent: if the user is already out, nothing is emitted.
   */
  private async removeDisconnectedPlayer(roomCode: string, playerId: string): Promise<void> {
    try {
      const room = await this.roomService.findByCode(roomCode);
      if (room.status !== RoomStatus.WAITING) return;
      if (room.host?.id === playerId) return;
      if (!room.players.some((p) => p.id === playerId)) return;

      // The old socket of a player who already reconnected times out later; the
      // person is still here on the new socket and must keep their seat.
      if (await this.hasLiveSocket(roomCode, playerId)) return;

      const updated = await this.roomService.leaveRoom({ roomId: room.id, userId: playerId });

      this.server.to(updated.roomCode).emit('player-left', {
        playerId,
        totalPlayers: updated.players.length,
        players: updated.players.map((p) => ({ id: p.id, name: p.name })),
      });
    } catch (error) {
      this.logger.warn(
        `Could not remove disconnected player ${playerId} from room ${roomCode}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
