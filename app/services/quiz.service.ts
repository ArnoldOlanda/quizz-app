import { api } from '@/lib';
import type {
  ApiResponse,
  Quiz,
  QuizCategory,
  CreateQuizRequest,
  UpdateQuizRequest,
  Question,
  CreateQuestionRequest,
  UpdateQuestionRequest,
} from '@/types';

export const quizService = {
  async getAll(): Promise<Quiz[]> {
    const response = await api.get<ApiResponse<Quiz[]>>('/quiz');
    return response.data.data;
  },

  async getById(id: string): Promise<Quiz> {
    const response = await api.get<ApiResponse<Quiz>>(`/quiz/${id}`);
    return response.data.data;
  },

  async create(data: CreateQuizRequest): Promise<Quiz> {
    const response = await api.post<ApiResponse<Quiz>>('/quiz', data);
    return response.data.data;
  },

  async update(id: string, data: UpdateQuizRequest): Promise<Quiz> {
    const response = await api.patch<ApiResponse<Quiz>>(`/quiz/${id}`, data);
    return response.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/quiz/${id}`);
  },

  async getCategories(): Promise<QuizCategory[]> {
    const response = await api.get<ApiResponse<QuizCategory[]>>('/quiz-category');
    return response.data.data;
  },
};

export const questionService = {
  async getAll(quizId?: string): Promise<Question[]> {
    const params = quizId ? { quizId } : {};
    const response = await api.get<ApiResponse<Question[]>>('/question', { params });
    return response.data.data;
  },

  async getById(id: string): Promise<Question> {
    const response = await api.get<ApiResponse<Question>>(`/question/${id}`);
    return response.data.data;
  },

  async create(data: CreateQuestionRequest): Promise<Question> {
    const response = await api.post<ApiResponse<Question>>('/question', data);
    return response.data.data;
  },

  async update(id: string, data: UpdateQuestionRequest): Promise<Question> {
    const response = await api.patch<ApiResponse<Question>>(`/question/${id}`, data);
    return response.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/question/${id}`);
  },
};
