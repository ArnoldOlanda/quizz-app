import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AnswerService } from 'src/answer/answer.service';
import { dataSource as dataSourceOptions } from 'src/config/dataSource';
import { seedTestData } from '../seed-test-data';
import { Answer } from 'src/answer/entities/answer.entity';
import { Game } from 'src/game/entities/game.entity';
import { Question } from 'src/question/entities/question.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { QuizCategory } from 'src/quiz/entities/quizCategory.entity';
import { Room } from 'src/room/entities/room.entity';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/auth/entities/role.entity';
import { Permission } from 'src/auth/entities/permission.entity';
import { EmailVerification } from 'src/auth/entities/emailVerification.entity';
import { PasswordResetToken } from 'src/auth/entities/passwordResetToken.entity';
import { Answer as AnswerEnum } from 'src/question/enums/answer.enum';
import { RoomStatus } from 'src/room/enums/roomStatus.enum';
import { generateRoomCode } from 'src/utils';
import { Difficulty } from 'src/quiz/enums/difficulty.enum';

describe('AnswerService unit test', () => {
  let service: AnswerService;
  let dataSource: DataSource;
  let module: TestingModule;
  let testUser1: User;
  let testUser2: User;
  let testQuiz: Quiz;
  let testQuestion1: Question;
  let testQuestion2: Question;
  let testGame: Game;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(dataSourceOptions),
        TypeOrmModule.forFeature([
          Answer,
          Game,
          Question,
          Quiz,
          QuizCategory,
          Room,
          User,
          Role,
          Permission,
          EmailVerification,
          PasswordResetToken,
        ]),
      ],
      providers: [AnswerService],
    }).compile();

    service = module.get<AnswerService>(AnswerService);
    dataSource = module.get<DataSource>(DataSource);

    // Seed test data
    const seedData = await seedTestData(dataSource);
    testUser1 = seedData.users[0];
    testUser2 = seedData.users[1];

    // Create test quiz with questions
    const quizRepository = dataSource.getRepository(Quiz);
    const questionRepository = dataSource.getRepository(Question);
    const roomRepository = dataSource.getRepository(Room);
    const gameRepository = dataSource.getRepository(Game);

    testQuiz = quizRepository.create({
      name: 'Test Quiz for Answers',
      difficulty: Difficulty.MEDIUM,
      user: testUser1,
    });
    await quizRepository.save(testQuiz);

    testQuestion1 = questionRepository.create({
      question: 'What is 2+2?',
      optionA: '3',
      optionB: '4',
      optionC: '5',
      optionD: '6',
      answer: AnswerEnum.B,
      quiz: testQuiz,
    });

    testQuestion2 = questionRepository.create({
      question: 'What is the capital of France?',
      optionA: 'London',
      optionB: 'Berlin',
      optionC: 'Paris',
      optionD: 'Madrid',
      answer: AnswerEnum.C,
      quiz: testQuiz,
    });

    await questionRepository.save([testQuestion1, testQuestion2]);

    // Create test room and game
    const testRoom = roomRepository.create({
      roomCode: generateRoomCode(),
      status: RoomStatus.IN_PROGRESS,
      host: testUser1,
      players: [testUser1, testUser2],
    });
    await roomRepository.save(testRoom);

    testGame = gameRepository.create({
      room: testRoom,
      quiz: testQuiz,
      startedAt: new Date(),
    });
    await gameRepository.save(testGame);
  });

  afterAll(async () => {
    await dataSource.destroy();
    await module.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new answer', async () => {
      const answer = await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1500,
      });

      expect(answer).toBeDefined();
      expect(answer.id).toBeDefined();
      expect(answer.game.id).toBe(testGame.id);
      expect(answer.question.id).toBe(testQuestion1.id);
      expect(answer.user.id).toBe(testUser1.id);
      expect(answer.answer).toBe(AnswerEnum.B);
      expect(answer.isCorrect).toBe(true);
      expect(answer.responseTime).toBe(1500);
    });

    it('should persist the points earned by a correct answer', async () => {
      const answer = await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1500,
      });

      const stored = await dataSource
        .getRepository(Answer)
        .findOneByOrFail({ id: answer.id });
      expect(stored.pointsEarned).toBe(1425);
    });

    it('should persist zero points for an incorrect answer', async () => {
      const answer = await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.A,
        isCorrect: false,
        responseTime: 1500,
      });

      const stored = await dataSource
        .getRepository(Answer)
        .findOneByOrFail({ id: answer.id });
      expect(stored.pointsEarned).toBe(0);
    });

    it('should throw NotFoundException for invalid game ID', async () => {
      await expect(
        service.create({
          gameId: '00000000-0000-0000-0000-000000000000',
          questionId: testQuestion1.id,
          userId: testUser1.id,
          answer: AnswerEnum.A,
          isCorrect: false,
          responseTime: 1000,
        }),
      ).rejects.toThrow('Game with ID');
    });

    it('should throw NotFoundException for invalid question ID', async () => {
      await expect(
        service.create({
          gameId: testGame.id,
          questionId: '00000000-0000-0000-0000-000000000000',
          userId: testUser1.id,
          answer: AnswerEnum.A,
          isCorrect: false,
          responseTime: 1000,
        }),
      ).rejects.toThrow('Question with ID');
    });

    it('should throw NotFoundException for invalid user ID', async () => {
      await expect(
        service.create({
          gameId: testGame.id,
          questionId: testQuestion1.id,
          userId: '00000000-0000-0000-0000-000000000000',
          answer: AnswerEnum.A,
          isCorrect: false,
          responseTime: 1000,
        }),
      ).rejects.toThrow('User with ID');
    });
  });

  describe('findByGame', () => {
    it('should find all answers for a game', async () => {
      await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1500,
      });

      await service.create({
        gameId: testGame.id,
        questionId: testQuestion2.id,
        userId: testUser2.id,
        answer: AnswerEnum.C,
        isCorrect: true,
        responseTime: 2000,
      });

      const answers = await service.findByGame(testGame.id);

      expect(answers).toBeDefined();
      expect(answers.length).toBeGreaterThan(0);
      expect(answers[0]).toHaveProperty('game');
      expect(answers[0]).toHaveProperty('question');
      expect(answers[0]).toHaveProperty('user');
    });
  });

  describe('findByPlayer', () => {
    it('should find all answers from a specific player', async () => {
      await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1500,
      });

      const answers = await service.findByPlayer(testUser1.id);

      expect(answers).toBeDefined();
      expect(answers.length).toBeGreaterThan(0);
      expect(answers.every((a) => a.user.id === testUser1.id)).toBe(true);
    });
  });

  describe('findByGameAndPlayer', () => {
    it('should find specific player answers in a game', async () => {
      await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1500,
      });

      const answers = await service.findByGameAndPlayer(testGame.id, testUser1.id);

      expect(answers).toBeDefined();
      expect(answers.length).toBeGreaterThan(0);
      expect(answers.every((a) => a.user.id === testUser1.id)).toBe(true);
      expect(answers.every((a) => a.game.id === testGame.id)).toBe(true);
    });
  });

  describe('getPlayerStatistics', () => {
    it('should calculate player statistics correctly', async () => {
      // Create multiple answers for the player
      await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1000,
      });

      await service.create({
        gameId: testGame.id,
        questionId: testQuestion2.id,
        userId: testUser1.id,
        answer: AnswerEnum.A,
        isCorrect: false,
        responseTime: 2000,
      });

      const stats = await service.getPlayerStatistics(testUser1.id);

      expect(stats).toBeDefined();
      expect(stats.totalGames).toBeGreaterThan(0);
      expect(stats.totalAnswers).toBeGreaterThan(0);
      expect(stats.correctAnswers).toBeGreaterThan(0);
      expect(stats.incorrectAnswers).toBeGreaterThan(0);
      expect(stats.accuracy).toBeGreaterThan(0);
      expect(stats.accuracy).toBeLessThanOrEqual(100);
      expect(stats.averageResponseTime).toBeGreaterThan(0);
      expect(stats.fastestResponse).toBeGreaterThan(0);
      expect(stats.slowestResponse).toBeGreaterThan(0);
    });

    it('should return zero statistics for player with no answers', async () => {
      const userRepository = dataSource.getRepository(User);
      const newUser = userRepository.create({
        name: 'New User',
        email: 'newuser@example.com',
        password: 'password123',
        isActive: true,
      });
      await userRepository.save(newUser);

      const stats = await service.getPlayerStatistics(newUser.id);

      expect(stats.totalGames).toBe(0);
      expect(stats.totalAnswers).toBe(0);
      expect(stats.correctAnswers).toBe(0);
      expect(stats.incorrectAnswers).toBe(0);
      expect(stats.accuracy).toBe(0);
      expect(stats.averageScore).toBe(0);
    });
  });

  describe('getPlayerStatistics average score', () => {
    it('should average the persisted points earned per game', async () => {
      const answers = await service.findByPlayer(testUser1.id);
      const games = new Set(answers.map((a) => a.game.id)).size;
      const total = answers.reduce((sum, a) => sum + a.pointsEarned, 0);

      const stats = await service.getPlayerStatistics(testUser1.id);

      expect(total).toBeGreaterThan(0);
      expect(stats.averageScore).toBe(Math.round(total / games));
    });
  });

  describe('getPlayerGames', () => {
    it('should summarise each game the player took part in', async () => {
      await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser2.id,
        answer: AnswerEnum.A,
        isCorrect: false,
        responseTime: 3000,
      });

      const page = await service.getPlayerGames(testUser1.id);
      const mine = await service.findByGameAndPlayer(testGame.id, testUser1.id);
      const theirs = await service.findByGameAndPlayer(testGame.id, testUser2.id);
      const myPoints = mine.reduce((sum, a) => sum + a.pointsEarned, 0);
      const theirPoints = theirs.reduce((sum, a) => sum + a.pointsEarned, 0);

      expect(page.total).toBe(1);
      expect(page.page).toBe(1);
      expect(page.items).toHaveLength(1);
      const entry = page.items[0];
      expect(entry.gameId).toBe(testGame.id);
      expect(entry.quizName).toBe('Test Quiz for Answers');
      expect(entry.totalPlayers).toBe(2);
      expect(entry.correctAnswers).toBe(mine.filter((a) => a.isCorrect).length);
      expect(entry.totalQuestions).toBe(2);
      expect(entry.points).toBe(myPoints);
      expect(myPoints).toBeGreaterThan(theirPoints);
      expect(entry.rank).toBe(1);
      expect(entry).toHaveProperty('endedAt');
    });

    it('should rank the other player behind', async () => {
      const page = await service.getPlayerGames(testUser2.id);
      const theirs = await service.findByGameAndPlayer(testGame.id, testUser2.id);

      expect(page.items[0].rank).toBe(2);
      expect(page.items[0].points).toBe(
        theirs.reduce((sum, a) => sum + a.pointsEarned, 0),
      );
    });

    it('should return an empty page for a player with no games', async () => {
      const page = await service.getPlayerGames(
        '00000000-0000-0000-0000-000000000000',
      );

      expect(page).toEqual({ items: [], total: 0, page: 1, limit: 10 });
    });

    it('should paginate with the requested limit', async () => {
      const page = await service.getPlayerGames(testUser1.id, 2, 1);

      expect(page.items).toEqual([]);
      expect(page.total).toBe(1);
      expect(page.page).toBe(2);
      expect(page.limit).toBe(1);
    });
  });

  describe('assertParticipant', () => {
    it('should accept a player of the game', async () => {
      await expect(
        service.assertParticipant(testGame.id, testUser1.id),
      ).resolves.toBeUndefined();
    });

    it('should reject a user who did not take part', async () => {
      const outsider = await dataSource.getRepository(User).save(
        dataSource.getRepository(User).create({
          name: 'Outsider',
          email: 'outsider@example.com',
          password: 'password123',
          isActive: true,
        }),
      );

      await expect(
        service.assertParticipant(testGame.id, outsider.id),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException for an unknown game', async () => {
      await expect(
        service.assertParticipant(
          '00000000-0000-0000-0000-000000000000',
          testUser1.id,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getGameResults', () => {
    it('should get complete game results with leaderboard', async () => {
      // Create answers for multiple players
      await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1000,
      });

      await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser2.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 2000,
      });

      const results = await service.getGameResults(testGame.id);

      expect(results).toBeDefined();
      expect(results.gameId).toBe(testGame.id);
      expect(results.quizName).toBe(testQuiz.name);
      expect(results.totalQuestions).toBe(2);
      expect(results.players).toBeDefined();
      expect(results.players.length).toBeGreaterThan(0);
      expect(results.players[0]).toHaveProperty('rank');
      expect(results.players[0]).toHaveProperty('totalPoints');
      expect(results.players[0]).toHaveProperty('accuracy');
      expect(results.players[0]).toHaveProperty('answers');
    });

    it('should report the persisted points instead of recomputing them', async () => {
      const first = await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1000,
      });
      const second = await service.create({
        gameId: testGame.id,
        questionId: testQuestion2.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1000,
      });
      await dataSource.getRepository(Answer).update(first.id, { pointsEarned: 777 });
      await dataSource.getRepository(Answer).update(second.id, { pointsEarned: 223 });

      const results = await service.getGameResults(testGame.id);
      const player = results.players.find((p) => p.playerId === testUser1.id)!;

      const reported = player.answers.map((a) => a.pointsEarned);
      expect(reported).toEqual(expect.arrayContaining([777, 223]));
      expect(player.totalPoints).toBe(reported.reduce((sum, p) => sum + p, 0));
    });

    it('should throw NotFoundException for invalid game ID', async () => {
      await expect(
        service.getGameResults('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Game with ID');
    });
  });

  describe('findAll', () => {
    it('should return all answers', async () => {
      const answers = await service.findAll();

      expect(answers).toBeDefined();
      expect(Array.isArray(answers)).toBe(true);
    });
  });

  describe('findOne', () => {
    it('should find an answer by ID', async () => {
      const createdAnswer = await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1500,
      });

      const foundAnswer = await service.findOne(createdAnswer.id);

      expect(foundAnswer).toBeDefined();
      expect(foundAnswer.id).toBe(createdAnswer.id);
    });

    it('should throw NotFoundException for invalid answer ID', async () => {
      await expect(
        service.findOne('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Answer with ID');
    });
  });

  describe('update', () => {
    it('should update an answer', async () => {
      const answer = await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.A,
        isCorrect: false,
        responseTime: 1500,
      });

      const updatedAnswer = await service.update(answer.id, {
        id: answer.id,
        isCorrect: true,
        responseTime: 1000,
      });

      expect(updatedAnswer.isCorrect).toBe(true);
      expect(updatedAnswer.responseTime).toBe(1000);
    });
  });

  describe('remove', () => {
    it('should soft delete an answer', async () => {
      const answer = await service.create({
        gameId: testGame.id,
        questionId: testQuestion1.id,
        userId: testUser1.id,
        answer: AnswerEnum.B,
        isCorrect: true,
        responseTime: 1500,
      });

      await service.remove(answer.id);

      await expect(service.findOne(answer.id)).rejects.toThrow('Answer with ID');
    });
  });
});
