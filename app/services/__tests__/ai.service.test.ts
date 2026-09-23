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
import { aiService } from '../ai.service';
import type { CreateQuestionFormData } from '@/schemas/quiz';

const mockedApi = jest.mocked(api);

const makeQuestion = (): CreateQuestionFormData =>
  ({
    text: 'Capital of France?',
    options: ['Paris', 'London', 'Berlin', 'Madrid'],
    correctAnswer: 0,
    difficulty: 'easy',
    timeLimit: 30,
  }) as CreateQuestionFormData;

describe('aiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateQuestions', () => {
    it('POSTs to /ai/generate-questions and returns the array directly (no nested .data unwrap)', async () => {
      const questions = [makeQuestion(), makeQuestion()];
      mockedApi.post.mockResolvedValueOnce({ data: questions } as never);

      const result = await aiService.generateQuestions({
        topic: 'Geography',
        count: 2,
      });

      expect(mockedApi.post).toHaveBeenCalledWith('/ai/generate-questions', {
        topic: 'Geography',
        count: 2,
      });
      expect(result).toEqual(questions);
    });
  });
});
