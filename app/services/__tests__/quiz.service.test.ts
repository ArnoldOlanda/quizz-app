jest.mock('@/lib', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

import { api } from '@/lib';
import { quizService, questionService } from '../quiz.service';
import type {
  CreateQuestionRequest,
  CreateQuizRequest,
  Question,
  Quiz,
  QuizCategory,
  UpdateQuestionRequest,
  UpdateQuizRequest,
} from '@/types';

const mockedApi = jest.mocked(api);
const ok = <T>(data: T) => ({ data: { data } });

const makeQuiz = (overrides: Partial<Quiz> = {}): Quiz =>
  ({
    id: 'q1',
    title: 'Capital Cities',
    description: 'Test your geography',
    categoryId: 'c1',
    difficulty: 'easy',
    questions: [],
    ...overrides,
  }) as Quiz;

const makeQuestion = (overrides: Partial<Question> = {}): Question =>
  ({
    id: 'qn1',
    text: 'Capital of France?',
    options: ['Paris', 'London'],
    correctAnswer: 0,
    quizId: 'q1',
    difficulty: 'easy',
    timeLimit: 30,
    ...overrides,
  }) as Question;

describe('quizService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAll', () => {
    it('GETs /quiz and returns the unwrapped array', async () => {
      const quizzes = [makeQuiz()];
      mockedApi.get.mockResolvedValueOnce(ok(quizzes) as never);

      const result = await quizService.getAll();

      expect(mockedApi.get).toHaveBeenCalledWith('/quiz');
      expect(result).toEqual(quizzes);
    });
  });

  describe('getById', () => {
    it('GETs /quiz/:id and returns the unwrapped quiz', async () => {
      const quiz = makeQuiz();
      mockedApi.get.mockResolvedValueOnce(ok(quiz) as never);

      const result = await quizService.getById('q1');

      expect(mockedApi.get).toHaveBeenCalledWith('/quiz/q1');
      expect(result).toEqual(quiz);
    });
  });

  describe('create', () => {
    it('POSTs /quiz with the payload and returns the unwrapped quiz', async () => {
      const payload: CreateQuizRequest = {
        title: 'New Quiz',
        description: 'desc',
        categoryId: 'c1',
        difficulty: 'easy',
      };
      const created = makeQuiz({ title: 'New Quiz' });
      mockedApi.post.mockResolvedValueOnce(ok(created) as never);

      const result = await quizService.create(payload);

      expect(mockedApi.post).toHaveBeenCalledWith('/quiz', payload);
      expect(result).toEqual(created);
    });
  });

  describe('update', () => {
    it('PATCHes /quiz/:id with the updates and returns the unwrapped quiz', async () => {
      const updates: UpdateQuizRequest = { title: 'Updated' };
      const updated = makeQuiz({ title: 'Updated' });
      mockedApi.patch.mockResolvedValueOnce(ok(updated) as never);

      const result = await quizService.update('q1', updates);

      expect(mockedApi.patch).toHaveBeenCalledWith('/quiz/q1', updates);
      expect(result).toEqual(updated);
    });
  });

  describe('delete', () => {
    it('DELETEs /quiz/:id', async () => {
      mockedApi.delete.mockResolvedValueOnce(undefined as never);

      await quizService.delete('q1');

      expect(mockedApi.delete).toHaveBeenCalledWith('/quiz/q1');
    });
  });

  describe('getCategories', () => {
    it('GETs /quiz-category and returns the unwrapped array', async () => {
      const categories: QuizCategory[] = [
        { id: 'c1', name: 'Geography', createdAt: '', updatedAt: '' },
      ] as QuizCategory[];
      mockedApi.get.mockResolvedValueOnce(ok(categories) as never);

      const result = await quizService.getCategories();

      expect(mockedApi.get).toHaveBeenCalledWith('/quiz-category');
      expect(result).toEqual(categories);
    });
  });
});

describe('questionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAll', () => {
    it('GETs /question with an empty params object when no quizId is provided', async () => {
      const questions = [makeQuestion()];
      mockedApi.get.mockResolvedValueOnce(ok(questions) as never);

      const result = await questionService.getAll();

      expect(mockedApi.get).toHaveBeenCalledWith('/question', { params: {} });
      expect(result).toEqual(questions);
    });

    it('GETs /question with the quizId filter when provided', async () => {
      const questions = [makeQuestion()];
      mockedApi.get.mockResolvedValueOnce(ok(questions) as never);

      const result = await questionService.getAll('q1');

      expect(mockedApi.get).toHaveBeenCalledWith('/question', { params: { quizId: 'q1' } });
      expect(result).toEqual(questions);
    });
  });

  describe('getById', () => {
    it('GETs /question/:id and returns the unwrapped question', async () => {
      const question = makeQuestion();
      mockedApi.get.mockResolvedValueOnce(ok(question) as never);

      const result = await questionService.getById('qn1');

      expect(mockedApi.get).toHaveBeenCalledWith('/question/qn1');
      expect(result).toEqual(question);
    });
  });

  describe('create', () => {
    it('POSTs /question with the payload and returns the unwrapped question', async () => {
      const payload: CreateQuestionRequest = {
        text: 'New?',
        options: ['a', 'b'],
        correctAnswer: 0,
        quizId: 'q1',
        difficulty: 'easy',
        timeLimit: 30,
      };
      const created = makeQuestion({ text: 'New?' });
      mockedApi.post.mockResolvedValueOnce(ok(created) as never);

      const result = await questionService.create(payload);

      expect(mockedApi.post).toHaveBeenCalledWith('/question', payload);
      expect(result).toEqual(created);
    });
  });

  describe('update', () => {
    it('PATCHes /question/:id with the updates and returns the unwrapped question', async () => {
      const updates: UpdateQuestionRequest = { text: 'updated' };
      const updated = makeQuestion({ text: 'updated' });
      mockedApi.patch.mockResolvedValueOnce(ok(updated) as never);

      const result = await questionService.update('qn1', updates);

      expect(mockedApi.patch).toHaveBeenCalledWith('/question/qn1', updates);
      expect(result).toEqual(updated);
    });
  });

  describe('delete', () => {
    it('DELETEs /question/:id', async () => {
      mockedApi.delete.mockResolvedValueOnce(undefined as never);

      await questionService.delete('qn1');

      expect(mockedApi.delete).toHaveBeenCalledWith('/question/qn1');
    });
  });
});
