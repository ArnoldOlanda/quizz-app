import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { quizService, questionService } from '@/services/quiz.service';
import type {
  CreateQuizRequest,
  UpdateQuizRequest,
  CreateQuestionRequest,
  UpdateQuestionRequest,
} from '@/types';

const QUIZZES_KEY = 'quizzes';
const QUESTIONS_KEY = 'questions';
const CATEGORIES_KEY = 'categories';

export const useQuizzes = () => {
  return useQuery({
    queryKey: [QUIZZES_KEY],
    queryFn: quizService.getAll,
  });
};

export const useQuiz = (id: string) => {
  return useQuery({
    queryKey: [QUIZZES_KEY, id],
    queryFn: () => quizService.getById(id),
    enabled: !!id,
  });
};

export const useQuizCategories = () => {
  return useQuery({
    queryKey: [CATEGORIES_KEY],
    queryFn: quizService.getCategories,
  });
};

export const useCreateQuiz = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateQuizRequest) => quizService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUIZZES_KEY] });
    },
  });
};

export const useUpdateQuiz = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateQuizRequest }) =>
      quizService.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: [QUIZZES_KEY] });
      queryClient.invalidateQueries({ queryKey: [QUIZZES_KEY, id] });
    },
  });
};

export const useDeleteQuiz = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => quizService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUIZZES_KEY] });
    },
  });
};

export const useQuestions = (quizId?: string) => {
  return useQuery({
    queryKey: [QUESTIONS_KEY, quizId],
    queryFn: () => questionService.getAll(quizId),
  });
};

export const useCreateQuestion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateQuestionRequest) => questionService.create(data),
    onSuccess: (_, data) => {
      queryClient.invalidateQueries({ queryKey: [QUESTIONS_KEY] });
      queryClient.invalidateQueries({ queryKey: [QUIZZES_KEY] });
      queryClient.invalidateQueries({ queryKey: [QUIZZES_KEY, data.quizId] });
    },
  });
};

export const useUpdateQuestion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateQuestionRequest }) =>
      questionService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUESTIONS_KEY] });
    },
  });
};

export const useDeleteQuestion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => questionService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUESTIONS_KEY] });
    },
  });
};
