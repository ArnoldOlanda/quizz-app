jest.mock('@/services/quiz.service', () => ({
  quizService: {
    getAll: jest.fn(),
    getById: jest.fn(),
    getCategories: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  questionService: {
    getAll: jest.fn(),
    getById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { questionService, quizService } from '@/services/quiz.service';
import {
  useCreateQuestion,
  useCreateQuiz,
  useDeleteQuestion,
  useDeleteQuiz,
  useQuestions,
  useQuiz,
  useQuizCategories,
  useQuizzes,
  useUpdateQuestion,
  useUpdateQuiz,
} from '../use-quiz';

const mockedQuizService = jest.mocked(quizService);
const mockedQuestionService = jest.mocked(questionService);

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(QueryClientProvider, { client: createTestQueryClient() }, children);

describe('use-quiz hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const makeQuiz = () =>
    ({
      id: 'q1',
      title: 'Capital Cities',
      description: 'desc',
      categoryId: 'c1',
      difficulty: 'easy',
      questions: [],
    }) as never;

  const makeQuestion = () =>
    ({
      id: 'qn1',
      text: 'Capital of France?',
      options: ['Paris', 'London'],
      correctAnswer: 0,
      quizId: 'q1',
      difficulty: 'easy',
      timeLimit: 30,
    }) as never;

  describe('useQuizzes (query)', () => {
    it('fetches quizzes with the [quizzes] key and returns the data', async () => {
      const quizzes = [makeQuiz()];
      mockedQuizService.getAll.mockResolvedValueOnce(quizzes as never);

      const { result } = renderHook(() => useQuizzes(), { wrapper });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(mockedQuizService.getAll).toHaveBeenCalledTimes(1);
      expect(result.current.data).toEqual(quizzes);
    });
  });

  describe('useQuiz (query with id)', () => {
    it('fetches the quiz by id when an id is provided', async () => {
      const quiz = makeQuiz();
      mockedQuizService.getById.mockResolvedValueOnce(quiz as never);

      const { result } = renderHook(() => useQuiz('q1'), { wrapper });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(mockedQuizService.getById).toHaveBeenCalledWith('q1');
      expect(result.current.data).toEqual(quiz);
    });

    it('does NOT fetch when id is an empty string (enabled: !!id)', async () => {
      const { result } = renderHook(() => useQuiz(''), { wrapper });

      expect(result.current.isPending || result.current.fetchStatus === 'idle').toBe(true);
      expect(mockedQuizService.getById).not.toHaveBeenCalled();
    });
  });

  describe('useQuizCategories (query)', () => {
    it('fetches categories with the [categories] key', async () => {
      const categories = [{ id: 'c1', name: 'Geography' }] as never;
      mockedQuizService.getCategories.mockResolvedValueOnce(categories as never);

      const { result } = renderHook(() => useQuizCategories(), { wrapper });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(mockedQuizService.getCategories).toHaveBeenCalledTimes(1);
      expect(result.current.data).toEqual(categories);
    });
  });

  describe('useCreateQuiz', () => {
    it('delegates to quizService.create with the payload', async () => {
      const payload = {
        title: 'New',
        description: 'd',
        categoryId: 'c1',
        difficulty: 'easy',
      };
      const created = makeQuiz();
      mockedQuizService.create.mockResolvedValueOnce(created as never);

      const { result } = renderHook(() => useCreateQuiz(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync(payload);
      });

      expect(mockedQuizService.create).toHaveBeenCalledWith(payload);
    });
  });

  describe('useUpdateQuiz', () => {
    it('calls quizService.update with id and payload', async () => {
      const updates = { title: 'Updated' };
      const updated = makeQuiz();
      mockedQuizService.update.mockResolvedValueOnce(updated as never);

      const { result } = renderHook(() => useUpdateQuiz(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync({ id: 'q1', data: updates });
      });

      expect(mockedQuizService.update).toHaveBeenCalledWith('q1', updates);
    });
  });

  describe('useDeleteQuiz', () => {
    it('calls quizService.delete with the quiz id', async () => {
      mockedQuizService.delete.mockResolvedValueOnce(undefined as never);

      const { result } = renderHook(() => useDeleteQuiz(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync('q1');
      });

      expect(mockedQuizService.delete).toHaveBeenCalledWith('q1');
    });
  });

  describe('useQuestions (query with optional quizId)', () => {
    it('fetches all questions when no quizId is provided', async () => {
      const questions = [makeQuestion()];
      mockedQuestionService.getAll.mockResolvedValueOnce(questions as never);

      const { result } = renderHook(() => useQuestions(), { wrapper });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(mockedQuestionService.getAll).toHaveBeenCalledWith(undefined);
    });

    it('passes the quizId filter to questionService.getAll when provided', async () => {
      const questions = [makeQuestion()];
      mockedQuestionService.getAll.mockResolvedValueOnce(questions as never);

      const { result } = renderHook(() => useQuestions('q1'), { wrapper });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(mockedQuestionService.getAll).toHaveBeenCalledWith('q1');
    });
  });

  describe('useCreateQuestion', () => {
    it('calls questionService.create with the payload', async () => {
      const payload = {
        text: 'Q?',
        options: ['a', 'b'],
        correctAnswer: 0,
        quizId: 'q1',
        difficulty: 'easy',
        timeLimit: 30,
      };
      const created = makeQuestion();
      mockedQuestionService.create.mockResolvedValueOnce(created as never);

      const { result } = renderHook(() => useCreateQuestion(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync(payload);
      });

      expect(mockedQuestionService.create).toHaveBeenCalledWith(payload);
    });
  });

  describe('useUpdateQuestion', () => {
    it('calls questionService.update with id and payload', async () => {
      const updates = { text: 'updated' };
      const updated = makeQuestion({ text: 'updated' });
      mockedQuestionService.update.mockResolvedValueOnce(updated as never);

      const { result } = renderHook(() => useUpdateQuestion(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync({ id: 'qn1', data: updates });
      });

      expect(mockedQuestionService.update).toHaveBeenCalledWith('qn1', updates);
    });
  });

  describe('useDeleteQuestion', () => {
    it('calls questionService.delete with the question id', async () => {
      mockedQuestionService.delete.mockResolvedValueOnce(undefined as never);

      const { result } = renderHook(() => useDeleteQuestion(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync('qn1');
      });

      expect(mockedQuestionService.delete).toHaveBeenCalledWith('qn1');
    });
  });
});
