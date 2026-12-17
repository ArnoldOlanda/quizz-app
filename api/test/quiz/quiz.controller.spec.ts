import { QuizController } from 'src/quiz/quiz.controller';
import { QuizService } from 'src/quiz/quiz.service';
import { QuizCategoryController } from 'src/quiz/quizCategory.controller';
import { QuizCategoryService } from 'src/quiz/quizCategory.service';
import { Difficulty } from 'src/quiz/enums/difficulty.enum';
import { META_ROLE } from 'src/auth/decorators/roleProtected.decorator';
import { Role } from 'src/auth/enums/validRoles.enum';

const handlers = (ctrl: { prototype: object }) =>
  Object.getOwnPropertyNames(ctrl.prototype).filter((n) => n !== 'constructor');

describe('QuizController', () => {
  let service: jest.Mocked<
    Pick<QuizService, 'create' | 'update' | 'remove' | 'findAll' | 'findOne'>
  >;
  let controller: QuizController;
  const user = { id: 'u1', roles: [] };

  beforeEach(() => {
    service = {
      create: jest.fn().mockResolvedValue({ id: 'q1' }),
      update: jest.fn().mockResolvedValue({ id: 'q1' }),
      remove: jest.fn().mockResolvedValue(undefined),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    controller = new QuizController(service as unknown as QuizService);
  });

  it('guards the whole controller with the JWT guard (S1)', () => {
    const guards = Reflect.getMetadata('__guards__', QuizController);
    expect(guards).toHaveLength(3);
  });

  it('creates the quiz owned by the authenticated user (S2)', async () => {
    const dto = { name: 'n', difficulty: Difficulty.EASY };
    await controller.create(dto, 'u1');
    expect(service.create).toHaveBeenCalledWith(dto, 'u1');
  });

  it('passes the authenticated user to update and remove (S3)', async () => {
    await controller.update('11111111-1111-4111-8111-111111111111', { name: 'x' }, user);
    await controller.remove('11111111-1111-4111-8111-111111111111', user);
    expect(service.update).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      { name: 'x' },
      user,
    );
    expect(service.remove).toHaveBeenCalledWith(
      '11111111-1111-4111-8111-111111111111',
      user,
    );
  });
});

describe('QuizCategoryController', () => {
  it('guards the whole controller (S1)', () => {
    expect(Reflect.getMetadata('__guards__', QuizCategoryController)).toHaveLength(3);
  });

  it('restricts create, update and remove to admins (S7)', () => {
    for (const name of ['create', 'update', 'remove']) {
      const fn = QuizCategoryController.prototype[name as 'create'];
      expect(Reflect.getMetadata(META_ROLE, fn)).toEqual([Role.ADMIN]);
      expect(Reflect.getMetadata('__guards__', fn)).toHaveLength(3);
    }
  });

  it('leaves category reads without a role restriction (S6)', () => {
    for (const name of ['findAll', 'findOne']) {
      const fn = QuizCategoryController.prototype[name as 'findAll'];
      expect(Reflect.getMetadata(META_ROLE, fn)).toBeUndefined();
    }
    expect(handlers(QuizCategoryController).sort()).toEqual(
      ['create', 'findAll', 'findOne', 'remove', 'update'],
    );
  });

  it('still delegates to the service', async () => {
    const svc = { create: jest.fn().mockResolvedValue({ id: 'c' }) };
    const ctrl = new QuizCategoryController(svc as unknown as QuizCategoryService);
    await ctrl.create({} as any);
    expect(svc.create).toHaveBeenCalled();
  });
});
