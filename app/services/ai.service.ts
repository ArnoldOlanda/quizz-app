import { api } from '@/lib';
import type { CreateQuestionFormData } from '@/schemas/quiz';
import { ApiResponse, Difficulty } from '@/types';

export interface GenerateQuestionsRequest {
  topic: string;
  description?: string;
  count: number;
  difficulty?: Difficulty;
}

export const aiService = {
  async generateQuestions(
    data: GenerateQuestionsRequest,
  ): Promise<CreateQuestionFormData[]> {
    const response = await api.post<ApiResponse<CreateQuestionFormData[]>>(
      '/ai/generate-questions',
      data,
    );
    return response.data.data;
  },
};