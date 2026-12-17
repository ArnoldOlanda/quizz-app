import { QuestionController } from 'src/question/question.controller';
import { QuestionService } from 'src/question/question.service';
import { Answer } from 'src/question/enums/answer.enum';

describe('QuestionController', () => {
  let service: jest.Mocked<
    Pick<QuestionService, 'create' | 'update' | 'remove' | 'findAll' | 'findOne'>
  >;
  let controller: QuestionController;
  const user = { id: 'u1', roles: [] };

  beforeEach(() => {
    service = {
      create: jest.fn().mockResolvedValue({ id: 'q' }),
      update: jest.fn().mockResolvedValue({ id: 'q' }),
      remove: jest.fn().mockResolvedValue(undefined),
      findAll: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue({ id: 'q' }),
    };
    controller = new QuestionController(service as unknown as QuestionService);
  });

  it('guards the whole controller with the JWT guard (S1)', () => {
    expect(Reflect.getMetadata('__guards__', QuestionController)).toHaveLength(3);
  });

  it('passes the authenticated user to create, update and remove (S4)', async () => {
    const dto = {
      question: 'q', optionA: 'a', optionB: 'b', optionC: 'c', optionD: 'd',
      answer: Answer.A, quizId: '11111111-1111-4111-8111-111111111111',
    };
    await controller.create(dto, user);
    await controller.update('q1', { question: 'x' }, user);
    await controller.remove('q1', user);

    expect(service.create).toHaveBeenCalledWith(dto, user);
    expect(service.update).toHaveBeenCalledWith('q1', { question: 'x' }, user);
    expect(service.remove).toHaveBeenCalledWith('q1', user);
  });

  it('keeps reads delegating unchanged (S6)', async () => {
    await controller.findAll('z');
    await controller.findOne('q1');
    expect(service.findAll).toHaveBeenCalledWith('z');
    expect(service.findOne).toHaveBeenCalledWith('q1');
  });
});
