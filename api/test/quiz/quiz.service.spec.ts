import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { QuizService } from 'src/quiz/quiz.service';
import { dataSource as dataSourceOptions } from 'src/config/dataSource';
import { seedTestData } from '../seed-test-data';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { QuizCategory } from 'src/quiz/entities/quizCategory.entity';
import { Question } from 'src/question/entities/question.entity';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/auth/entities/role.entity';
import { Permission } from 'src/auth/entities/permission.entity';
import { EmailVerification } from 'src/auth/entities/emailVerification.entity';
import { PasswordResetToken } from 'src/auth/entities/passwordResetToken.entity';
import { Game } from 'src/game/entities/game.entity';
import { Room } from 'src/room/entities/room.entity';
import { Answer } from 'src/answer/entities/answer.entity';
import { Answer as AnswerEnum } from 'src/question/enums/answer.enum';
import { Difficulty } from 'src/quiz/enums/difficulty.enum';

describe('QuizService unit test', () => {
  let service: QuizService;
  let dataSource: DataSource;
  let module: TestingModule;
  let testUser1: User;
  let testUser2: User;
  let testCategory: QuizCategory;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(dataSourceOptions),
        TypeOrmModule.forFeature([
          Quiz,
          QuizCategory,
          Question,
          User,
          Role,
          Permission,
          EmailVerification,
          PasswordResetToken,
          Game,
          Room,
          Answer,
        ]),
      ],
      providers: [QuizService],
    }).compile();

    service = module.get<QuizService>(QuizService);
    dataSource = module.get<DataSource>(DataSource);

    // Seed test data
    const seedData = await seedTestData(dataSource);
    testUser1 = seedData.users[0];
    testUser2 = seedData.users[1];

    // Create test category
    const categoryRepository = dataSource.getRepository(QuizCategory);
    testCategory = categoryRepository.create({
      name: 'Test Category',
    });
    await categoryRepository.save(testCategory);
  });

  afterAll(async () => {
    await dataSource.destroy();
    await module.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a quiz with category and user', async () => {
      const quiz = await service.create({
        name: 'Test Quiz 1',
        difficulty: Difficulty.EASY,
        categoryId: testCategory.id,
        userId: testUser1.id,
      });

      expect(quiz).toBeDefined();
      expect(quiz.id).toBeDefined();
      expect(quiz.name).toBe('Test Quiz 1');
      expect(quiz.difficulty).toBe(Difficulty.EASY);
      expect(quiz.category?.id).toBe(testCategory.id);
      expect(quiz.user?.id).toBe(testUser1.id);
    });

    it('should create a quiz without category', async () => {
      const quiz = await service.create({
        name: 'Test Quiz 2',
        difficulty: Difficulty.MEDIUM,
        userId: testUser1.id,
      });

      expect(quiz).toBeDefined();
      expect(quiz.name).toBe('Test Quiz 2');
      expect(quiz.category).toBeUndefined();
    });

    it('should create a quiz without user', async () => {
      const quiz = await service.create({
        name: 'Test Quiz 3',
        difficulty: Difficulty.HARD,
        categoryId: testCategory.id,
      });

      expect(quiz).toBeDefined();
      expect(quiz.name).toBe('Test Quiz 3');
      expect(quiz.user).toBeUndefined();
    });

    it('should throw NotFoundException for invalid category ID', async () => {
      await expect(
        service.create({
          name: 'Test Quiz',
          difficulty: Difficulty.EASY,
          categoryId: '00000000-0000-0000-0000-000000000000',
          userId: testUser1.id,
        }),
      ).rejects.toThrow('Category with ID');
    });

    it('should throw NotFoundException for invalid user ID', async () => {
      await expect(
        service.create({
          name: 'Test Quiz',
          difficulty: Difficulty.EASY,
          categoryId: testCategory.id,
          userId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow('User with ID');
    });
  });

  describe('findAll', () => {
    it('should return all quizzes', async () => {
      await service.create({
        name: 'Quiz A',
        difficulty: Difficulty.EASY,
        userId: testUser1.id,
      });

      await service.create({
        name: 'Quiz B',
        difficulty: Difficulty.MEDIUM,
        userId: testUser2.id,
      });

      const quizzes = await service.findAll();

      expect(quizzes).toBeDefined();
      expect(quizzes.length).toBeGreaterThan(0);
      expect(quizzes[0]).toHaveProperty('name');
      expect(quizzes[0]).toHaveProperty('difficulty');
    });
  });

  describe('findOne', () => {
    it('should find a quiz by ID', async () => {
      const createdQuiz = await service.create({
        name: 'Find One Quiz',
        difficulty: Difficulty.EASY,
        userId: testUser1.id,
      });

      const foundQuiz = await service.findOne(createdQuiz.id);

      expect(foundQuiz).toBeDefined();
      expect(foundQuiz.id).toBe(createdQuiz.id);
      expect(foundQuiz.name).toBe(createdQuiz.name);
    });

    it('should throw NotFoundException for invalid quiz ID', async () => {
      await expect(
        service.findOne('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Quiz with ID');
    });
  });

  describe('findByCategory', () => {
    it('should find quizzes by category', async () => {
      await service.create({
        name: 'Category Quiz 1',
        difficulty: Difficulty.EASY,
        categoryId: testCategory.id,
        userId: testUser1.id,
      });

      await service.create({
        name: 'Category Quiz 2',
        difficulty: Difficulty.MEDIUM,
        categoryId: testCategory.id,
        userId: testUser1.id,
      });

      const quizzes = await service.findByCategory(testCategory.id);

      expect(quizzes).toBeDefined();
      expect(quizzes.length).toBeGreaterThan(0);
      expect(quizzes.every((q) => q.category?.id === testCategory.id)).toBe(true);
    });
  });

  describe('findByUser', () => {
    it('should find quizzes by user', async () => {
      await service.create({
        name: 'User Quiz 1',
        difficulty: Difficulty.EASY,
        userId: testUser1.id,
      });

      await service.create({
        name: 'User Quiz 2',
        difficulty: Difficulty.MEDIUM,
        userId: testUser1.id,
      });

      const quizzes = await service.findByUser(testUser1.id);

      expect(quizzes).toBeDefined();
      expect(quizzes.length).toBeGreaterThan(0);
      expect(quizzes.every((q) => q.user?.id === testUser1.id)).toBe(true);
    });
  });

  describe('findByDifficulty', () => {
    it('should find quizzes by difficulty', async () => {
      await service.create({
        name: 'Easy Quiz 1',
        difficulty: Difficulty.EASY,
        userId: testUser1.id,
      });

      await service.create({
        name: 'Easy Quiz 2',
        difficulty: Difficulty.EASY,
        userId: testUser2.id,
      });

      const quizzes = await service.findByDifficulty(Difficulty.EASY);

      expect(quizzes).toBeDefined();
      expect(quizzes.length).toBeGreaterThan(0);
      expect(quizzes.every((q) => q.difficulty === Difficulty.EASY)).toBe(true);
    });
  });

  describe('update', () => {
    it('should update quiz name and difficulty', async () => {
      const quiz = await service.create({
        name: 'Original Name',
        difficulty: Difficulty.EASY,
        userId: testUser1.id,
      });

      const updatedQuiz = await service.update(quiz.id, {
        name: 'Updated Name',
        difficulty: Difficulty.HARD,
      });

      expect(updatedQuiz.name).toBe('Updated Name');
      expect(updatedQuiz.difficulty).toBe(Difficulty.HARD);
    });

    it('should update quiz category', async () => {
      const quiz = await service.create({
        name: 'Quiz to Update',
        difficulty: Difficulty.MEDIUM,
        userId: testUser1.id,
      });

      const updatedQuiz = await service.update(quiz.id, {
        categoryId: testCategory.id,
      });

      expect(updatedQuiz.category?.id).toBe(testCategory.id);
    });

    it('should set category to null', async () => {
      const quiz = await service.create({
        name: 'Quiz with Category',
        difficulty: Difficulty.EASY,
        categoryId: testCategory.id,
        userId: testUser1.id,
      });

      const updatedQuiz = await service.update(quiz.id, {
        categoryId: null,
      });

      expect(updatedQuiz.category).toBeNull();
    });

    it('should update quiz user', async () => {
      const quiz = await service.create({
        name: 'Quiz to Change User',
        difficulty: Difficulty.MEDIUM,
        userId: testUser1.id,
      });

      const updatedQuiz = await service.update(quiz.id, {
        userId: testUser2.id,
      });

      expect(updatedQuiz.user?.id).toBe(testUser2.id);
    });

    it('should throw NotFoundException for invalid quiz ID', async () => {
      await expect(
        service.update('00000000-0000-0000-0000-000000000000', {
          name: 'Updated',
        }),
      ).rejects.toThrow('Quiz with ID');
    });

    it('should throw NotFoundException for invalid category ID', async () => {
      const quiz = await service.create({
        name: 'Quiz',
        difficulty: Difficulty.EASY,
        userId: testUser1.id,
      });

      await expect(
        service.update(quiz.id, {
          categoryId: '00000000-0000-0000-0000-000000000000',
        }),
      ).rejects.toThrow('Category with ID');
    });
  });

  describe('remove', () => {
    it('should soft delete a quiz and its questions', async () => {
      const quiz = await service.create({
        name: 'Quiz to Delete',
        difficulty: Difficulty.EASY,
        userId: testUser1.id,
      });

      // Add a question to the quiz
      const questionRepository = dataSource.getRepository(Question);
      const question = questionRepository.create({
        question: 'Test Question',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.A,
        quiz: quiz,
      });
      await questionRepository.save(question);

      await service.remove(quiz.id);

      await expect(service.findOne(quiz.id)).rejects.toThrow('Quiz with ID');
    });
  });

  describe('restore', () => {
    it('should restore a soft-deleted quiz and its questions', async () => {
      const quiz = await service.create({
        name: 'Quiz to Restore',
        difficulty: Difficulty.MEDIUM,
        userId: testUser1.id,
      });

      // Add a question
      const questionRepository = dataSource.getRepository(Question);
      const question = questionRepository.create({
        question: 'Test Question',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.A,
        quiz: quiz,
      });
      await questionRepository.save(question);

      await service.remove(quiz.id);
      const restoredQuiz = await service.restore(quiz.id);

      expect(restoredQuiz).toBeDefined();
      expect(restoredQuiz.id).toBe(quiz.id);
    });
  });

  describe('permanentlyDelete', () => {
    it('should permanently delete a quiz', async () => {
      const quiz = await service.create({
        name: 'Quiz to Permanently Delete',
        difficulty: Difficulty.HARD,
        userId: testUser1.id,
      });

      await service.remove(quiz.id);
      await service.permanentlyDelete(quiz.id);

      const quizRepository = dataSource.getRepository(Quiz);
      const deletedQuiz = await quizRepository.findOne({
        where: { id: quiz.id },
        withDeleted: true,
      });

      expect(deletedQuiz).toBeNull();
    });

    it('should throw NotFoundException for invalid quiz ID', async () => {
      await expect(
        service.permanentlyDelete('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Quiz with ID');
    });
  });
});
