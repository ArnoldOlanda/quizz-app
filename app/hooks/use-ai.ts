import { useMutation } from '@tanstack/react-query';
import { aiService, type GenerateQuestionsRequest } from '@/services/ai.service';

export const useGenerateQuestions = () => {
  return useMutation({
    mutationFn: (data: GenerateQuestionsRequest) =>
      aiService.generateQuestions(data),
  });
};
