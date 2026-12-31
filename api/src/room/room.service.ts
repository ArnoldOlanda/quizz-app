import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { generateRoomCode } from '../utils';
import { RoomStatus } from './enums/roomStatus.enum';
import { Room } from './entities/room.entity';
import { User } from '../users/entities/user.entity';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { JoinRoomDto } from './dto/join-room.dto';

/** Join/leave input: the payload DTO plus the user id taken from the authenticated socket. */
export type RoomMembershipInput = JoinRoomDto & { userId: string; playerId?: string };
import { GameService } from 'src/game/game.service';

@Injectable()
export class RoomService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly gameService: GameService,
  ) {}

  /**
   * Genera un código de sala único
   * Intenta hasta 10 veces para evitar colisiones
   */
  private async generateUniqueRoomCode(): Promise<string> {
    const maxAttempts = 10;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const roomCode = generateRoomCode();
      
      // Verificar si el código ya existe
      const existingRoom = await this.roomRepository.findOne({
        where: { roomCode },
      });
      
      if (!existingRoom) {
        return roomCode;
      }
    }
    
    throw new ConflictException(
      'No se pudo generar un código de sala único. Intente nuevamente.',
    );
  }

  /**
   * Crear una nueva sala con código generado automáticamente
   */
  async create(createRoomDto: CreateRoomDto, hostId?: string): Promise<Room> {
    // Generar código único para la sala
    const roomCode = await this.generateUniqueRoomCode();

    const room = this.roomRepository.create({
      roomCode,
      status: RoomStatus.WAITING,
    });

    // El host viene del usuario autenticado, nunca del body
    if (hostId) {
      const host = await this.userRepository.findOne({
        where: { id: hostId },
      });

      if (!host) {
        throw new NotFoundException(
          `Usuario con ID ${hostId} no encontrado`,
        );
      }

      room.host = host;
    }

    // Guardar la sala primero para obtener su id generado
    const savedRoom = await this.roomRepository.save(room);

    // Crear juego si se proporciona un quizId (necesita el id real de la sala)
    if (createRoomDto.quizId) {
      await this.gameService.create({
        roomId: savedRoom.id,
        quizId: createRoomDto.quizId,
      });
    }

    return this.roomRepository.findOneOrFail({
      where: { id: savedRoom.id },
      relations: ['host', 'players', 'games'],
    });
  }

  /**
   * Obtener todas las salas (excluyendo eliminadas)
   */
  async findAll(): Promise<Room[]> {
    return this.roomRepository.find({
      relations: ['host', 'players', 'games'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Buscar una sala por ID
   */
  async findOne(id: string): Promise<Room> {
    const room = await this.roomRepository.findOne({
      where: { id },
      relations: ['host', 'players', 'games'],
    });

    if (!room) {
      throw new NotFoundException(`Sala con ID ${id} no encontrada`);
    }

    return room;
  }

  /**
   * Buscar una sala por código
   */
  async findByCode(roomCode: string): Promise<Room> {
    const room = await this.roomRepository.findOne({
      where: { roomCode },
      relations: ['host', 'players', 'games'],
    });

    if (!room) {
      throw new NotFoundException(`Sala con código ${roomCode} no encontrada`);
    }

    return room;
  }

  /**
   * Actualizar una sala
   */
  async update(id: string, updateRoomDto: UpdateRoomDto & { hostId?: string | null },
  ): Promise<Room> {
    const room = await this.roomRepository.preload({
      id,
      ...updateRoomDto,
    });

    if (!room) {
      throw new NotFoundException(`Sala con ID ${id} no encontrada`);
    }

    // Actualizar host si se proporciona
    if (updateRoomDto.hostId !== undefined) {
      if (updateRoomDto.hostId === null) {
        room.host = null;
      } else {
        const host = await this.userRepository.findOne({
          where: { id: updateRoomDto.hostId },
        });

        if (!host) {
          throw new NotFoundException(
            `Usuario con ID ${updateRoomDto.hostId} no encontrado`,
          );
        }

        room.host = host;
      }
    }

    const updatedRoom = await this.roomRepository.save(room);
    return updatedRoom;
  }

  /**
   * Eliminar una sala (soft delete)
   */
  async remove(id: string): Promise<void> {
    const room = await this.findOne(id);
    if (!room) {
      throw new NotFoundException(`Sala con ID ${id} no encontrada`);
    } 
    await this.roomRepository.softDelete(id);
  }

  /**
   * Restaurar una sala eliminada
   */
  async restore(id: string): Promise<Room> {
    await this.roomRepository.restore(id);
    return this.findOne(id);
  }

  /**
   * Eliminar permanentemente una sala
   */
  async permanentlyDelete(id: string): Promise<void> {
    const room = await this.roomRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!room) {
      throw new NotFoundException(`Sala con ID ${id} no encontrada`);
    }

    await this.roomRepository.delete(id);
  }

  /**
   * Unirse a una sala
   */
  async joinRoom(joinRoomDto: RoomMembershipInput): Promise<Room> {
    const room = await this.roomRepository.findOne({
      where: { id: joinRoomDto.roomId },
      relations: ['host', 'players', 'games'],
    });

    if (!room) {
      throw new NotFoundException(`Sala con ID ${joinRoomDto.roomId} no encontrada`);
    }

    if (room.status !== RoomStatus.WAITING) {
      throw new BadRequestException('Sala no disponible para unirse');
    }

    const user = await this.userRepository.findOne({
      where: { id: joinRoomDto.userId },
    });

    if (!user) {
      throw new NotFoundException(`Usuario con ID ${joinRoomDto.userId} no encontrado`);
    }

    // Joining twice (a repeated tap, a reconnect) must not list the player twice.
    if (room.players.some((player) => player.id === user.id)) {
      return room;
    }

    room.players.push(user);
    await this.roomRepository.save(room);
    return room;
  }

  async leaveRoom(joinRoomDto: RoomMembershipInput): Promise<Room> {
    const room = await this.roomRepository.findOne({
      where: { id: joinRoomDto.roomId },
      relations: ['host', 'players', 'games'],
    });

    if (!room) {
      throw new NotFoundException(`Sala con ID ${joinRoomDto.roomId} no encontrada`);
    }

    if (room.status !== RoomStatus.WAITING) {
      throw new BadRequestException('Sala no disponible para unirse');
    }

    const user = await this.userRepository.findOne({
      where: { id: joinRoomDto.userId },
    });

    if (!user) {
      throw new NotFoundException(`Usuario con ID ${joinRoomDto.userId} no encontrado`);
    }

    // Remover el usuario de la sala
    room.players = room.players.filter((player) => player.id !== joinRoomDto.userId);
    await this.roomRepository.save(room);
    return room;
  }
}
