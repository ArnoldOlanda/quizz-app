jest.mock('@/services/ai.service', () => ({
  aiService: {
    generateQuestions: jest.fn(),
  },
}));

import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { aiService } from '@/services/ai.service';
import { useGenerateQuestions } from '../use-ai';

const mockedAiService = jest.mocked(aiService);

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(
    QueryClientProvider,
    {
      client: new QueryClient({
        defaultOptions: {
          queries: { retry: false, gcTime: 0 },
          mutations: { retry: false },
        },
      }),
    },
    children,
  );

describe('useGenerateQuestions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delegates to aiService.generateQuestions with the request data', async () => {
    const questions = [
      { text: 'Capital of France?', options: ['Paris'], correctAnswer: 0, difficulty: 'easy', timeLimit: 30 },
    ];
    mockedAiService.generateQuestions.mockResolvedValueOnce(questions as never);

    const { result } = renderHook(() => useGenerateQuestions(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        topic: 'Geography',
        count: 1,
      });
    });

    expect(mockedAiService.generateQuestions).toHaveBeenCalledWith({
      topic: 'Geography',
      count: 1,
    });
  });
});
