import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { QuestionService } from 'src/question/question.service';
import { dataSource as dataSourceOptions } from 'src/config/dataSource';
import { seedTestData } from '../seed-test-data';
import { Question } from 'src/question/entities/question.entity';
import { Quiz } from 'src/quiz/entities/quiz.entity';
import { QuizCategory } from 'src/quiz/entities/quizCategory.entity';
import { User } from 'src/users/entities/user.entity';
import { Role } from 'src/auth/entities/role.entity';
import { Permission } from 'src/auth/entities/permission.entity';
import { EmailVerification } from 'src/auth/entities/emailVerification.entity';
import { PasswordResetToken } from 'src/auth/entities/passwordResetToken.entity';
import { Game } from 'src/game/entities/game.entity';
import { Room } from 'src/room/entities/room.entity';
import { Answer } from 'src/answer/entities/answer.entity';
import { Answer as AnswerEnum } from 'src/question/enums/answer.enum';
import { OwnershipActor } from 'src/quiz/quiz-ownership';
import { Difficulty } from 'src/quiz/enums/difficulty.enum';

describe('QuestionService unit test', () => {
  let service: QuestionService;
  let dataSource: DataSource;
  let module: TestingModule;
  let owner: OwnershipActor;
  let testUser: User;
  let testQuiz: Quiz;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot(dataSourceOptions),
        TypeOrmModule.forFeature([
          Question,
          Quiz,
          QuizCategory,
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
      providers: [QuestionService],
    }).compile();

    service = module.get<QuestionService>(QuestionService);
    dataSource = module.get<DataSource>(DataSource);

    // Seed test data
    const seedData = await seedTestData(dataSource);
    testUser = seedData.users[0];
    owner = { id: testUser.id, roles: [] };

    // Create test quiz
    const quizRepository = dataSource.getRepository(Quiz);
    testQuiz = quizRepository.create({
      name: 'Test Quiz for Questions',
      difficulty: Difficulty.MEDIUM,
      user: testUser,
    });
    await quizRepository.save(testQuiz);
  });

  afterAll(async () => {
    await dataSource.destroy();
    await module.close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new question', async () => {
      const question = await service.create({
        quizId: testQuiz.id,
        question: 'What is 2+2?',
        optionA: '3',
        optionB: '4',
        optionC: '5',
        optionD: '6',
        answer: AnswerEnum.B,
      }, owner);

      expect(question).toBeDefined();
      expect(question.id).toBeDefined();
      expect(question.question).toBe('What is 2+2?');
      expect(question.optionA).toBe('3');
      expect(question.optionB).toBe('4');
      expect(question.optionC).toBe('5');
      expect(question.optionD).toBe('6');
      expect(question.answer).toBe(AnswerEnum.B);
      expect(question.quiz.id).toBe(testQuiz.id);
    });

    it('should throw NotFoundException for invalid quiz ID', async () => {
      await expect(
        service.create({
          quizId: '00000000-0000-0000-0000-000000000000',
          question: 'Test Question',
          optionA: 'A',
          optionB: 'B',
          optionC: 'C',
          optionD: 'D',
          answer: AnswerEnum.A,
        }, owner),
      ).rejects.toThrow('Quiz with ID');
    });
  });

  describe('findAll', () => {
    it('should return all questions', async () => {
      await service.create({
        quizId: testQuiz.id,
        question: 'Question 1',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.A,
      }, owner);

      await service.create({
        quizId: testQuiz.id,
        question: 'Question 2',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.B,
      }, owner);

      const questions = await service.findAll();

      expect(questions).toBeDefined();
      expect(questions.length).toBeGreaterThan(0);
      expect(questions[0]).toHaveProperty('question');
      expect(questions[0]).toHaveProperty('quiz');
    });
  });

  describe('findOne', () => {
    it('should find a question by ID', async () => {
      const createdQuestion = await service.create({
        quizId: testQuiz.id,
        question: 'Find One Question',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.C,
      }, owner);

      const foundQuestion = await service.findOne(createdQuestion.id);

      expect(foundQuestion).toBeDefined();
      expect(foundQuestion.id).toBe(createdQuestion.id);
      expect(foundQuestion.question).toBe(createdQuestion.question);
    });

    it('should throw NotFoundException for invalid question ID', async () => {
      await expect(
        service.findOne('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Question with ID');
    });
  });

  describe('findByQuiz', () => {
    it('should find all questions for a quiz', async () => {
      await service.create({
        quizId: testQuiz.id,
        question: 'Quiz Question 1',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.A,
      }, owner);

      await service.create({
        quizId: testQuiz.id,
        question: 'Quiz Question 2',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.B,
      }, owner);

      const questions = await service.findByQuiz(testQuiz.id);

      expect(questions).toBeDefined();
      expect(questions.length).toBeGreaterThan(0);
      expect(questions.every((q) => q.quiz.id === testQuiz.id)).toBe(true);
    });

    it('should throw NotFoundException for invalid quiz ID', async () => {
      await expect(
        service.findByQuiz('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Quiz with ID');
    });
  });

  describe('countByQuiz', () => {
    it('should count questions for a quiz', async () => {
      const quizRepository = dataSource.getRepository(Quiz);
      const newQuiz = quizRepository.create({
        name: 'Count Quiz',
        difficulty: Difficulty.EASY,
        user: testUser,
      });
      await quizRepository.save(newQuiz);

      await service.create({
        quizId: newQuiz.id,
        question: 'Question 1',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.A,
      }, owner);

      await service.create({
        quizId: newQuiz.id,
        question: 'Question 2',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.B,
      }, owner);

      const count = await service.countByQuiz(newQuiz.id);

      expect(count).toBe(2);
    });
  });

  describe('update', () => {
    it('should update a question', async () => {
      const question = await service.create({
        quizId: testQuiz.id,
        question: 'Original Question',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.A,
      }, owner);

      const updatedQuestion = await service.update(question.id, {
        question: 'Updated Question',
        answer: AnswerEnum.B,
      }, owner);

      expect(updatedQuestion.question).toBe('Updated Question');
      expect(updatedQuestion.answer).toBe(AnswerEnum.B);
    });

    it('should throw NotFoundException for invalid question ID', async () => {
      await expect(
        service.update('00000000-0000-0000-0000-000000000000', {
          question: 'Updated',
        }, owner),
      ).rejects.toThrow('Question with ID');
    });
  });

  describe('remove', () => {
    it('should soft delete a question', async () => {
      const question = await service.create({
        quizId: testQuiz.id,
        question: 'Question to Delete',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.A,
      }, owner);

      await service.remove(question.id, owner);

      await expect(service.findOne(question.id)).rejects.toThrow('Question with ID');
    });

    it('should throw NotFoundException for invalid question ID', async () => {
      await expect(
        service.remove('00000000-0000-0000-0000-000000000000', owner),
      ).rejects.toThrow('Question with ID');
    });
  });

  describe('restore', () => {
    it('should restore a soft-deleted question', async () => {
      const question = await service.create({
        quizId: testQuiz.id,
        question: 'Question to Restore',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.C,
      }, owner);

      await service.remove(question.id, owner);
      const restoredQuestion = await service.restore(question.id);

      expect(restoredQuestion).toBeDefined();
      expect(restoredQuestion.id).toBe(question.id);
    });

    it('should throw NotFoundException for invalid question ID', async () => {
      await expect(
        service.restore('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Question with ID');
    });
  });

  describe('permanentlyDelete', () => {
    it('should permanently delete a question', async () => {
      const question = await service.create({
        quizId: testQuiz.id,
        question: 'Question to Permanently Delete',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        answer: AnswerEnum.D,
      }, owner);

      await service.remove(question.id, owner);
      await service.permanentlyDelete(question.id);

      const questionRepository = dataSource.getRepository(Question);
      const deletedQuestion = await questionRepository.findOne({
        where: { id: question.id },
        withDeleted: true,
      });

      expect(deletedQuestion).toBeNull();
    });

    it('should throw NotFoundException for invalid question ID', async () => {
      await expect(
        service.permanentlyDelete('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow('Question with ID');
    });
  });

  describe('bulkCreate', () => {
    it('should create multiple questions at once', async () => {
      const questions = [
        {
          question: 'Bulk Question 1',
          optionA: 'A1',
          optionB: 'B1',
          optionC: 'C1',
          optionD: 'D1',
          answer: AnswerEnum.A,
        },
        {
          question: 'Bulk Question 2',
          optionA: 'A2',
          optionB: 'B2',
          optionC: 'C2',
          optionD: 'D2',
          answer: AnswerEnum.B,
        },
        {
          question: 'Bulk Question 3',
          optionA: 'A3',
          optionB: 'B3',
          optionC: 'C3',
          optionD: 'D3',
          answer: AnswerEnum.C,
        },
      ];

      const createdQuestions = await service.bulkCreate(testQuiz.id, questions);

      expect(createdQuestions).toBeDefined();
      expect(createdQuestions.length).toBe(3);
      expect(createdQuestions[0].question).toBe('Bulk Question 1');
      expect(createdQuestions[1].question).toBe('Bulk Question 2');
      expect(createdQuestions[2].question).toBe('Bulk Question 3');
    });

    it('should throw NotFoundException for invalid quiz ID', async () => {
      const questions = [
        {
          question: 'Question',
          optionA: 'A',
          optionB: 'B',
          optionC: 'C',
          optionD: 'D',
          answer: AnswerEnum.A,
        },
      ];

      await expect(
        service.bulkCreate('00000000-0000-0000-0000-000000000000', questions),
      ).rejects.toThrow('Quiz with ID');
    });

    it('should handle empty array', async () => {
      const createdQuestions = await service.bulkCreate(testQuiz.id, []);

      expect(createdQuestions).toBeDefined();
      expect(createdQuestions.length).toBe(0);
    });
  });

  describe('ownership', () => {
    const other: OwnershipActor = { id: 'someone-else', roles: [] };
    const admin: OwnershipActor = { id: 'admin-id', roles: [{ name: 'admin' }] };
    const dto = {
      question: 'Owned Question',
      optionA: 'A',
      optionB: 'B',
      optionC: 'C',
      optionD: 'D',
      answer: AnswerEnum.A,
    };

    it('should refuse create in a quiz the user does not own', async () => {
      await expect(
        service.create({ ...dto, quizId: testQuiz.id }, other),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should refuse create in a quiz without owner for non-admins, allow admins', async () => {
      const orphan = await dataSource
        .getRepository(Quiz)
        .save(
          dataSource
            .getRepository(Quiz)
            .create({ name: 'Orphan', difficulty: Difficulty.MEDIUM }),
        );

      await expect(
        service.create({ ...dto, quizId: orphan.id }, owner),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.create({ ...dto, quizId: orphan.id }, admin),
      ).resolves.toBeDefined();
    });

    it('should refuse update and remove to a non-owner and not change the question', async () => {
      const question = await service.create({ ...dto, quizId: testQuiz.id }, owner);

      await expect(
        service.update(question.id, { question: 'Hacked' }, other),
      ).rejects.toThrow(ForbiddenException);
      await expect(service.remove(question.id, admin)).rejects.toThrow(
        ForbiddenException,
      );
      expect((await service.findOne(question.id)).question).toBe('Owned Question');
    });

    it('should never move a question to another quiz', async () => {
      const question = await service.create({ ...dto, quizId: testQuiz.id }, owner);
      const otherQuiz = await dataSource.getRepository(Quiz).save(
        dataSource
          .getRepository(Quiz)
          .create({ name: 'Other', difficulty: Difficulty.EASY, user: testUser }),
      );

      await service.update(question.id, { quizId: otherQuiz.id } as any, owner);

      expect((await service.findOne(question.id)).quiz.id).toBe(testQuiz.id);
    });
  });
});
