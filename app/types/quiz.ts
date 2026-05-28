export enum Difficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum AnswerOption {
  A = 'A',
  B = 'B',
  C = 'C',
  D = 'D',
}

export interface QuizCategory {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  answer: AnswerOption;
  createdAt: string;
  updatedAt: string;
}

export interface Quiz {
  id: string;
  name: string;
  difficulty: Difficulty;
  category: QuizCategory | null;
  user: {
    id: string;
    name: string;
    email: string;
  } | null;
  questions: Question[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateQuizRequest {
  name: string;
  difficulty: Difficulty;
  categoryId?: string | null;
}

export interface UpdateQuizRequest {
  name?: string;
  difficulty?: Difficulty;
  categoryId?: string | null;
}

export interface CreateQuestionRequest {
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  answer: AnswerOption;
  quizId: string;
}

export interface UpdateQuestionRequest {
  question?: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  answer?: AnswerOption;
}
