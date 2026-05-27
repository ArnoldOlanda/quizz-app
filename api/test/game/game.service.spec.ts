import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { GameService } from 'src/game/game.service';
import { dataSource as dataSourceOptions } from 'src/config/dataSource';
import { seedTestData } from '../seed-test-data';
import { Game } from 'src/game/entities/game.entity';
import { Room } from 'src/room/entities/room.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { Question } from 'src/question/entities/question.entity';
import { QuizCategory } from 'src/quiz/entities/quizCategory.entity';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/auth/entities/role.entity';
import { Permission } from 'src/auth/entities/permission.entity';
import { EmailVerification } from 'src/auth/entities/emailVerification.entity';
import { PasswordResetToken } from 'src/auth/entities/passwordResetToken.entity';
import { Answer } from 'src/answer/entities/answer.entity';
import { RoomStatus } from 'src/room/enums/roomStatus.enum';
import { Answer as AnswerEnum } from 'src/question/enums/answer.enum';
import { generateRoomCode } from 'src/utils';
import { Difficulty } from 'src/quiz/enums/difficulty.enum';

describe('GameService unit test', () => {
  let service: GameService;
  let dataSource: DataSource;
  let module: TestingModule;
  let testUser: User;
  let testQuiz: Quiz;
  let testRoom: Room;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(dataSourceOptions),
        TypeOrmModule.forFeature([
          Game,
          Room,
          Quiz,
          Question,
          QuizCategory,
          User,
          Role,
          Permission,
          EmailVerification,
          PasswordResetToken,
          Answer,
        ]),
      ],
      providers: [GameService],
    }).compile();

    service = module.get<GameService>(GameService);
    dataSource = module.get<DataSource>(DataSource);

    // Seed test data
    const seedData = await seedTestData(dataSource);
    testUser = seedData.users[0];

    // Create test quiz with questions
    const quizRepository = dataSource.getRepository(Quiz);
    const questionRepository = dataSource.getRepository(Question);

    testQuiz = quizRepository.create({
      name: 'Test Quiz',
      difficulty: Difficulty.EASY,
      user: testUser,
    });
    await quizRepository.save(testQuiz);

    // Create test questions
    const question1 = questionRepository.create({
      question: 'What is 2+2?',
      optionA: '3',
      optionB: '4',
      optionC: '5',
      optionD: '6',
      answer: AnswerEnum.B,
      quiz: testQuiz,
    });

    const question2 = questionRepository.create({
      question: 'What is the capital of France?',
      optionA: 'London',
      optionB: 'Berlin',
      optionC: 'Paris',
      optionD: 'Madrid',
      answer: AnswerEnum.C,
      quiz: testQuiz,
    });

    await questionRepository.save([question1, question2]);

    // Create test room
    const roomRepository = dataSource.getRepository(Room);
    testRoom = roomRepository.create({
      roomCode: generateRoomCode(),
      status: RoomStatus.WAITING,
      host: testUser,
      players: [testUser],
    });
    await roomRepository.save(testRoom);
  });

  afterAll(async () => {
    await dataSource.destroy();
    await module.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new game with room and quiz', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      expect(game).toBeDefined();
      expect(game.id).toBeDefined();
      expect(game.room.id).toBe(testRoom.id);
      expect(game.quiz.id).toBe(testQuiz.id);
      expect(game.startedAt).toBeDefined();
    });

    it('should throw NotFoundException for invalid room ID', async () => {
      await expect(
        service.create({
          roomId: '00000000-0000-0000-0000-000000000000',
          quizId: testQuiz.id,
        }),
      ).rejects.toThrow('Room or Quiz with the given ID not found');
    });

    it('should throw NotFoundException for invalid quiz ID', async () => {
      await expect(
        service.create({
          roomId: testRoom.id,
          quizId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow('Room or Quiz with the given ID not found');
    });
  });

  describe('startGame', () => {
    it('should start a game and update room status', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const startedGame = await service.startGame(game.id);

      expect(startedGame).toBeDefined();
      expect(startedGame.room.status).toBe(RoomStatus.IN_PROGRESS);
      expect(startedGame.startedAt).toBeDefined();
    });

    it('should throw NotFoundException for invalid game ID', async () => {
      await expect(
        service.startGame('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Game with the given ID not found');
    });
  });

  describe('getGameState', () => {
    it('should retrieve game state with all relations', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const gameState = await service.getGameState(game.id);

      expect(gameState).toBeDefined();
      expect(gameState.room).toBeDefined();
      expect(gameState.quiz).toBeDefined();
      expect(gameState.quiz.questions).toBeDefined();
      expect(gameState.quiz.questions.length).toBeGreaterThan(0);
    });

    it('should throw NotFoundException for invalid game ID', async () => {
      await expect(
        service.getGameState('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Game with the given ID not found');
    });
  });

  describe('submitAnswer', () => {
    it('should calculate points for correct answer', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const gameState = await service.getGameState(game.id);
      const question = gameState.quiz.questions[0];

      const result = await service.submitAnswer(
        game.id,
        question.id,
        testUser.id,
        question.answer,
        1000, // 1 second
      );

      expect(result.isCorrect).toBe(true);
      expect(result.points).toBeGreaterThan(1000); // Base points + speed bonus
      expect(result.correctAnswer).toBe(question.answer);
    });

    it('should return zero points for incorrect answer', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const gameState = await service.getGameState(game.id);
      const question = gameState.quiz.questions[0];

      const result = await service.submitAnswer(
        game.id,
        question.id,
        testUser.id,
        AnswerEnum.A, // Wrong answer
        1000,
      );

      expect(result.isCorrect).toBe(false);
      expect(result.points).toBe(0);
      expect(result.correctAnswer).toBe(question.answer);
    });

    it('should give higher points for faster answers', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const gameState = await service.getGameState(game.id);
      const question = gameState.quiz.questions[0];

      const fastResult = await service.submitAnswer(
        game.id,
        question.id,
        testUser.id,
        question.answer,
        500, // Fast answer
      );

      const slowResult = await service.submitAnswer(
        game.id,
        question.id,
        testUser.id,
        question.answer,
        5000, // Slow answer
      );

      expect(fastResult.points).toBeGreaterThan(slowResult.points);
    });

    it('should throw NotFoundException for invalid game ID', async () => {
      await expect(
        service.submitAnswer(
          '00000000-0000-0000-0000-000000000000',
          'question-id',
          testUser.id,
          AnswerEnum.A,
          1000,
        ),
      ).rejects.toThrow('Game with the given ID not found');
    });

    it('should throw NotFoundException for invalid question ID', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      await expect(
        service.submitAnswer(
          game.id,
          '00000000-0000-0000-0000-000000000000',
          testUser.id,
          AnswerEnum.A,
          1000,
        ),
      ).rejects.toThrow('Question not found in this quiz');
    });
  });

  describe('calculateLeaderboard', () => {
    it('should calculate leaderboard with correct rankings', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const playerScores = new Map();
      playerScores.set('player1', {
        playerId: 'player1',
        playerName: 'Player 1',
        points: 1500,
        correctAnswers: 2,
      });
      playerScores.set('player2', {
        playerId: 'player2',
        playerName: 'Player 2',
        points: 1200,
        correctAnswers: 1,
      });
      playerScores.set('player3', {
        playerId: 'player3',
        playerName: 'Player 3',
        points: 1800,
        correctAnswers: 2,
      });

      const leaderboard = await service.calculateLeaderboard(game.id, playerScores);

      expect(leaderboard).toHaveLength(3);
      expect(leaderboard[0].rank).toBe(1);
      expect(leaderboard[0].medal).toBe('gold');
      expect(leaderboard[0].points).toBe(1800);
      expect(leaderboard[1].rank).toBe(2);
      expect(leaderboard[1].medal).toBe('silver');
      expect(leaderboard[2].rank).toBe(3);
      expect(leaderboard[2].medal).toBe('bronze');
    });

    it('should handle empty leaderboard', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const playerScores = new Map();
      const leaderboard = await service.calculateLeaderboard(game.id, playerScores);

      expect(leaderboard).toHaveLength(0);
    });
  });

  describe('endGame', () => {
    it('should end game and update room status to FINISHED', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const endedGame = await service.endGame(game.id);

      expect(endedGame).toBeDefined();
      expect(endedGame.endedAt).toBeDefined();
      expect(endedGame.room.status).toBe(RoomStatus.FINISHED);
    });

    it('should throw NotFoundException for invalid game ID', async () => {
      await expect(
        service.endGame('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Game with the given ID not found');
    });
  });

  describe('reconnectToGame', () => {
    it('should allow player to reconnect and retrieve game state', async () => {
      const game = await service.create({
        roomId: testRoom.id,
        quizId: testQuiz.id,
      });

      const reconnectData = await service.reconnectToGame(game.id, testUser.id);

      expect(reconnectData).toBeDefined();
      expect(reconnectData.game).toBeDefined();
      expect(reconnectData.currentQuestion).toBe(1); // No answers yet
      expect(reconnectData.playerAnswers).toHaveLength(0);
    });

    it('should throw NotFoundException for invalid game ID', async () => {
      await expect(
        service.reconnectToGame('00000000-0000-0000-0000-000000000000', testUser.id),
      ).rejects.toThrow('Game with the given ID not found');
    });
  });
});
