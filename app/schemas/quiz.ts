import { z } from 'zod';
import { Difficulty, AnswerOption } from '@/types/quiz';

export const createQuizSchema = z.object({
  name: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(100, 'Máximo 100 caracteres'),
  difficulty: z.nativeEnum(Difficulty, { error: 'Seleccioná una dificultad' }),
  categoryId: z.string().uuid().optional().nullable(),
});

export type CreateQuizFormData = z.infer<typeof createQuizSchema>;

export const createQuestionSchema = z.object({
  question: z.string().min(5, 'La pregunta debe tener al menos 5 caracteres').max(255, 'Máximo 255 caracteres'),
  optionA: z.string().min(1, 'La opción A es obligatoria').max(255, 'Máximo 255 caracteres'),
  optionB: z.string().min(1, 'La opción B es obligatoria').max(255, 'Máximo 255 caracteres'),
  optionC: z.string().min(1, 'La opción C es obligatoria').max(255, 'Máximo 255 caracteres'),
  optionD: z.string().min(1, 'La opción D es obligatoria').max(255, 'Máximo 255 caracteres'),
  answer: z.nativeEnum(AnswerOption, { error: 'Seleccioná la respuesta correcta' }),
});

export type CreateQuestionFormData = z.infer<typeof createQuestionSchema>;
