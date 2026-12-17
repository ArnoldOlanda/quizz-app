import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RoomService } from 'src/room/room.service';
import { GameService } from 'src/game/game.service';
import { dataSource as dataSourceOptions } from 'src/config/dataSource';
import { seedTestData } from '../seed-test-data';
import { Room } from 'src/room/entities/room.entity';
import { User } from 'src/users/entities/user.entity';
import { Game } from 'src/game/entities/game.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { Question } from 'src/question/entities/question.entity';
import { QuizCategory } from 'src/quiz/entities/quizCategory.entity';
import { Role } from 'src/auth/entities/role.entity';
import { Permission } from 'src/auth/entities/permission.entity';
import { EmailVerification } from 'src/auth/entities/emailVerification.entity';
import { PasswordResetToken } from 'src/auth/entities/passwordResetToken.entity';
import { Answer } from 'src/answer/entities/answer.entity';
import { RoomStatus } from 'src/room/enums/roomStatus.enum';

describe('RoomService unit test', () => {
  let service: RoomService;
  let gameService: GameService;
  let dataSource: DataSource;
  let module: TestingModule;
  let testUser1: User;
  let testUser2: User;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(dataSourceOptions),
        TypeOrmModule.forFeature([
          Room,
          User,
          Game,
          Quiz,
          Question,
          QuizCategory,
          Role,
          Permission,
          EmailVerification,
          PasswordResetToken,
          Answer,
        ]),
      ],
      providers: [RoomService, GameService],
    }).compile();

    service = module.get<RoomService>(RoomService);
    gameService = module.get<GameService>(GameService);
    dataSource = module.get<DataSource>(DataSource);

    // Seed test data
    const seedData = await seedTestData(dataSource);
    testUser1 = seedData.users[0];
    testUser2 = seedData.users[1];
  });

  afterAll(async () => {
    await dataSource.destroy();
    await module.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a room with unique code', async () => {
      const room = await service.create({}, testUser1.id);

      expect(room).toBeDefined();
      expect(room.id).toBeDefined();
      expect(room.roomCode).toBeDefined();
      expect(room.roomCode).toHaveLength(8);
      expect(room.status).toBe(RoomStatus.WAITING);
      expect(room.host?.id).toBe(testUser1.id);
    });

    it('should create a room without host', async () => {
      const room = await service.create({});

      expect(room).toBeDefined();
      expect(room.roomCode).toBeDefined();
      expect(room.host).toBeNull();
    });

    it('should throw NotFoundException for invalid host ID', async () => {
      await expect(
        service.create({}, '00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Usuario con ID');
    });

    it('should take the host from the argument, not from the body', async () => {
      const room = await service.create(
        { hostId: testUser2.id } as any,
        testUser1.id,
      );

      expect(room.host?.id).toBe(testUser1.id);
    });

    it('should generate unique room codes', async () => {
      const room1 = await service.create({}, testUser1.id);
      const room2 = await service.create({}, testUser1.id);

      expect(room1.roomCode).not.toBe(room2.roomCode);
    });
  });

  describe('findAll', () => {
    it('should return all rooms', async () => {
      await service.create({}, testUser1.id);
      await service.create({}, testUser2.id);

      const rooms = await service.findAll();

      expect(rooms).toBeDefined();
      expect(rooms.length).toBeGreaterThan(0);
      expect(rooms[0]).toHaveProperty('roomCode');
      expect(rooms[0]).toHaveProperty('status');
    });
  });

  describe('findOne', () => {
    it('should find a room by ID', async () => {
      const createdRoom = await service.create({}, testUser1.id);
      const foundRoom = await service.findOne(createdRoom.id);

      expect(foundRoom).toBeDefined();
      expect(foundRoom.id).toBe(createdRoom.id);
      expect(foundRoom.roomCode).toBe(createdRoom.roomCode);
    });

    it('should throw NotFoundException for invalid room ID', async () => {
      await expect(
        service.findOne('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Sala con ID');
    });
  });

  describe('findByCode', () => {
    it('should find a room by code', async () => {
      const createdRoom = await service.create({}, testUser1.id);
      const foundRoom = await service.findByCode(createdRoom.roomCode);

      expect(foundRoom).toBeDefined();
      expect(foundRoom.id).toBe(createdRoom.id);
      expect(foundRoom.roomCode).toBe(createdRoom.roomCode);
    });

    it('should throw NotFoundException for invalid room code', async () => {
      await expect(service.findByCode('INVALID1')).rejects.toThrow('Sala con código');
    });
  });

  describe('update', () => {
    it('should update room status', async () => {
      const room = await service.create({}, testUser1.id);

      const updatedRoom = await service.update(room.id, {
        status: RoomStatus.IN_PROGRESS,
      });

      expect(updatedRoom.status).toBe(RoomStatus.IN_PROGRESS);
    });

    it('should update room host', async () => {
      const room = await service.create({}, testUser1.id);

      const updatedRoom = await service.update(room.id, {
        hostId: testUser2.id,
      });

      expect(updatedRoom.host?.id).toBe(testUser2.id);
    });

    it('should set host to null', async () => {
      const room = await service.create({}, testUser1.id);

      const updatedRoom = await service.update(room.id, {
        hostId: null,
      });

      expect(updatedRoom.host).toBeNull();
    });

    it('should throw NotFoundException for invalid room ID', async () => {
      await expect(
        service.update('00000000-0000-0000-0000-000000000000', {
          status: RoomStatus.IN_PROGRESS,
        }),
      ).rejects.toThrow('Sala con ID');
    });

    it('should throw NotFoundException for invalid host ID', async () => {
      const room = await service.create({}, testUser1.id);

      await expect(
        service.update(room.id, {
          hostId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow('Usuario con ID');
    });
  });

  describe('remove', () => {
    it('should soft delete a room', async () => {
      const room = await service.create({}, testUser1.id);

      await service.remove(room.id);

      await expect(service.findOne(room.id)).rejects.toThrow('Sala con ID');
    });

    it('should throw NotFoundException for invalid room ID', async () => {
      await expect(
        service.remove('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Sala con ID');
    });
  });

  describe('restore', () => {
    it('should restore a soft-deleted room', async () => {
      const room = await service.create({}, testUser1.id);
      await service.remove(room.id);

      const restoredRoom = await service.restore(room.id);

      expect(restoredRoom).toBeDefined();
      expect(restoredRoom.id).toBe(room.id);
    });
  });

  describe('permanentlyDelete', () => {
    it('should permanently delete a room', async () => {
      const room = await service.create({}, testUser1.id);
      await service.remove(room.id);

      await service.permanentlyDelete(room.id);

      const roomRepository = dataSource.getRepository(Room);
      const deletedRoom = await roomRepository.findOne({
        where: { id: room.id },
        withDeleted: true,
      });

      expect(deletedRoom).toBeNull();
    });

    it('should throw NotFoundException for invalid room ID', async () => {
      await expect(
        service.permanentlyDelete('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Sala con ID');
    });
  });

  describe('joinRoom', () => {
    it('should allow a user to join a room', async () => {
      const room = await service.create({}, testUser1.id);

      const updatedRoom = await service.joinRoom({
        roomId: room.id,
        userId: testUser2.id,
        playerId: testUser2.id,
      });

      expect(updatedRoom.players).toBeDefined();
      expect(updatedRoom.players.length).toBeGreaterThan(0);
      expect(updatedRoom.players.some((p) => p.id === testUser2.id)).toBe(true);
    });

    it('should throw NotFoundException for invalid room ID', async () => {
      await expect(
        service.joinRoom({
          roomId: '00000000-0000-0000-0000-000000000000',
          userId: testUser1.id,
          playerId: testUser1.id,
        }),
      ).rejects.toThrow('Sala con ID');
    });

    it('should throw NotFoundException for invalid user ID', async () => {
      const room = await service.create({}, testUser1.id);

      await expect(
        service.joinRoom({
          roomId: room.id,
          userId: '00000000-0000-0000-0000-000000000000',
          playerId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow('Usuario con ID');
    });

    it('should throw BadRequestException if room is not in WAITING status', async () => {
      const room = await service.create({}, testUser1.id);
      await service.update(room.id, { status: RoomStatus.IN_PROGRESS });

      await expect(
        service.joinRoom({
          roomId: room.id,
          userId: testUser2.id,
          playerId: testUser2.id,
        }),
      ).rejects.toThrow('Sala no disponible para unirse');
    });
  });

  describe('leaveRoom', () => {
    it('should allow a user to leave a room', async () => {
      const room = await service.create({}, testUser1.id);
      await service.joinRoom({
        roomId: room.id,
        userId: testUser2.id,
        playerId: testUser2.id,
      });

      const updatedRoom = await service.leaveRoom({
        roomId: room.id,
        userId: testUser2.id,
        playerId: testUser2.id,
      });

      expect(updatedRoom.players.some((p) => p.id === testUser2.id)).toBe(false);
    });

    it('should throw NotFoundException for invalid room ID', async () => {
      await expect(
        service.leaveRoom({
          roomId: '00000000-0000-0000-0000-000000000000',
          userId: testUser1.id,
          playerId: testUser1.id,
        }),
      ).rejects.toThrow('Sala con ID');
    });

    it('should throw NotFoundException for invalid user ID', async () => {
      const room = await service.create({}, testUser1.id);

      await expect(
        service.leaveRoom({
          roomId: room.id,
          userId: '00000000-0000-0000-0000-000000000000',
          playerId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow('Usuario con ID');
    });

    it('should throw BadRequestException if room is not in WAITING status', async () => {
      const room = await service.create({}, testUser1.id);
      await service.update(room.id, { status: RoomStatus.IN_PROGRESS });

      await expect(
        service.leaveRoom({
          roomId: room.id,
          userId: testUser1.id,
          playerId: testUser1.id,
        }),
      ).rejects.toThrow('Sala no disponible para unirse');
    });
  });
});
