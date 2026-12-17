import { ForbiddenException } from '@nestjs/common';
import { QuizService } from 'src/quiz/quiz.service';
import { QuestionService } from 'src/question/question.service';
import { assertCanModifyQuiz } from 'src/quiz/quiz-ownership';
import { RoomService } from 'src/room/room.service';

const owner = { id: 'owner', roles: [] };
const other = { id: 'other', roles: [] };
const admin = { id: 'admin', roles: [{ name: 'admin' }] };

describe('assertCanModifyQuiz', () => {
  it('allows the owner', () => {
    expect(() => assertCanModifyQuiz({ user: { id: 'owner' } }, owner)).not.toThrow();
  });
  it('refuses a non-owner and an admin who is not the owner', () => {
    expect(() => assertCanModifyQuiz({ user: { id: 'owner' } }, other)).toThrow(ForbiddenException);
    expect(() => assertCanModifyQuiz({ user: { id: 'owner' } }, admin)).toThrow(ForbiddenException);
  });
  it('lets only admins modify a quiz without owner', () => {
    expect(() => assertCanModifyQuiz({ user: null }, owner)).toThrow(ForbiddenException);
    expect(() => assertCanModifyQuiz({}, admin)).not.toThrow();
  });
});

describe('QuizService ownership (mocked repositories)', () => {
  const quiz = { id: 'q', name: 'n', user: { id: 'owner' } };
  let quizRepo: any, questionRepo: any, service: QuizService;

  beforeEach(() => {
    quizRepo = {
      findOne: jest.fn().mockResolvedValue(quiz),
      preload: jest.fn().mockResolvedValue({ ...quiz }),
      save: jest.fn().mockImplementation(async (q) => q),
      softDelete: jest.fn(),
      create: jest.fn().mockImplementation((q) => q),
    };
    questionRepo = { softDelete: jest.fn() };
    service = new QuizService(quizRepo, {} as any, {
      findOne: jest.fn().mockResolvedValue({ id: 'owner' }),
    } as any, questionRepo);
  });

  it('updates and removes for the owner', async () => {
    await expect(service.update('q', { name: 'x' }, owner)).resolves.toBeDefined();
    await service.remove('q', owner);
    expect(quizRepo.softDelete).toHaveBeenCalledWith('q');
  });

  it('refuses a non-owner without touching data', async () => {
    await expect(service.update('q', { name: 'x' }, other)).rejects.toThrow(ForbiddenException);
    await expect(service.remove('q', other)).rejects.toThrow(ForbiddenException);
    expect(quizRepo.save).not.toHaveBeenCalled();
    expect(quizRepo.softDelete).not.toHaveBeenCalled();
    expect(questionRepo.softDelete).not.toHaveBeenCalled();
  });

  it('null-owner quiz is admin-only', async () => {
    quizRepo.findOne.mockResolvedValue({ ...quiz, user: null });
    await expect(service.update('q', { name: 'x' }, owner)).rejects.toThrow(ForbiddenException);
    await expect(service.update('q', { name: 'x' }, admin)).resolves.toBeDefined();
    await expect(service.remove('q', owner)).rejects.toThrow(ForbiddenException);
    await service.remove('q', admin);
    expect(quizRepo.softDelete).toHaveBeenCalledTimes(1);
  });

  it('create uses the userId argument as owner', async () => {
    const created = await service.create({ name: 'n', difficulty: 'easy' as any }, 'owner');
    expect(created.user).toEqual({ id: 'owner' });
  });
});

describe('QuestionService ownership (mocked repositories)', () => {
  const quiz = { id: 'q', user: { id: 'owner' } };
  const question = { id: 'x', question: 'old', quiz };
  let qRepo: any, quizRepo: any, service: QuestionService;
  const dto = { question: 'n', optionA: 'a', optionB: 'b', optionC: 'c', optionD: 'd', answer: 'A' as any, quizId: 'q' };

  beforeEach(() => {
    qRepo = {
      findOne: jest.fn().mockResolvedValue(question),
      preload: jest.fn().mockImplementation(async (v) => ({ ...question, ...v })),
      save: jest.fn().mockImplementation(async (v) => v),
      create: jest.fn().mockImplementation((v) => v),
      softDelete: jest.fn(),
    };
    quizRepo = { findOne: jest.fn().mockResolvedValue(quiz) };
    service = new QuestionService(qRepo, quizRepo);
  });

  it('create: owner ok, non-owner 403, null-owner admin-only', async () => {
    await expect(service.create(dto, owner)).resolves.toBeDefined();
    await expect(service.create(dto, other)).rejects.toThrow(ForbiddenException);
    quizRepo.findOne.mockResolvedValue({ id: 'q', user: null });
    await expect(service.create(dto, owner)).rejects.toThrow(ForbiddenException);
    await expect(service.create(dto, admin)).resolves.toBeDefined();
  });

  it('update/remove: owner ok, non-owner 403 without writes', async () => {
    await expect(service.update('x', { question: 'new' }, owner)).resolves.toBeDefined();
    await service.remove('x', owner);
    expect(qRepo.softDelete).toHaveBeenCalledWith('x');

    qRepo.save.mockClear(); qRepo.softDelete.mockClear();
    await expect(service.update('x', { question: 'new' }, other)).rejects.toThrow(ForbiddenException);
    await expect(service.remove('x', admin)).rejects.toThrow(ForbiddenException);
    expect(qRepo.save).not.toHaveBeenCalled();
    expect(qRepo.softDelete).not.toHaveBeenCalled();
  });

  it('update never forwards quizId', async () => {
    await service.update('x', { question: 'new', quizId: 'other' } as any, owner);
    expect(qRepo.preload).toHaveBeenCalledWith({ id: 'x', question: 'new' });
  });
});

describe('RoomService.create host argument', () => {
  it('uses the trailing hostId, ignoring any body hostId', async () => {
    const roomRepo: any = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((r) => r),
      save: jest.fn().mockImplementation(async (r) => ({ ...r, id: 'r' })),
      findOneOrFail: jest.fn().mockImplementation(async () => ({ id: 'r' })),
    };
    const userRepo: any = { findOne: jest.fn().mockResolvedValue({ id: 'jwt-user' }) };
    const service = new RoomService(roomRepo, userRepo, {} as any);

    await service.create({ hostId: 'body-user' } as any, 'jwt-user');

    expect(userRepo.findOne).toHaveBeenCalledWith({ where: { id: 'jwt-user' } });
    expect(roomRepo.save.mock.calls[0][0].host).toEqual({ id: 'jwt-user' });
  });
});
