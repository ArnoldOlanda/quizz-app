import { create } from 'zustand';
import type { LeaderboardEntry, GameQuestion } from '@/types';

export type GamePhase =
  | 'waiting'
  | 'countdown'
  | 'question'
  | 'answer-feedback'
  | 'leaderboard'
  | 'ended';

interface GameState {
  phase: GamePhase;
  gameId: string | null;
  currentQuestionIndex: number;
  currentQuestion: GameQuestion | null;
  totalQuestions: number;
  questionTimeLimit: number;
  timeRemaining: number;
  leaderboard: LeaderboardEntry[];
  myAnswer: string | null;
  isCorrect: boolean | null;
  correctAnswer: string | null;
  finalStats: {
    totalQuestions: number;
    averageScore: number;
  } | null;

  setGameId: (gameId: string) => void;
  setTotalQuestions: (total: number) => void;
  startQuestion: (question: GameQuestion, index: number, timeLimit: number) => void;
  updateTimer: (timeRemaining: number) => void;
  submitAnswer: (answer: string, isCorrect: boolean, correctAnswer: string) => void;
  setLeaderboard: (leaderboard: LeaderboardEntry[]) => void;
  setPhase: (phase: GamePhase) => void;
  endGame: (stats: { totalQuestions: number; averageScore: number }) => void;
  reset: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  phase: 'waiting',
  gameId: null,
  currentQuestionIndex: 0,
  currentQuestion: null,
  totalQuestions: 0,
  questionTimeLimit: 0,
  timeRemaining: 0,
  leaderboard: [],
  myAnswer: null,
  isCorrect: null,
  correctAnswer: null,
  finalStats: null,

  setGameId: (gameId) => set({ gameId }),

  setTotalQuestions: (totalQuestions) => set({ totalQuestions }),

  startQuestion: (question, index, timeLimit) =>
    set({
      phase: 'question',
      currentQuestion: question,
      currentQuestionIndex: index,
      questionTimeLimit: timeLimit,
      timeRemaining: timeLimit,
      myAnswer: null,
      isCorrect: null,
      correctAnswer: null,
    }),

  updateTimer: (timeRemaining) => set({ timeRemaining }),

  submitAnswer: (answer, isCorrect, correctAnswer) =>
    set({
      phase: 'answer-feedback',
      myAnswer: answer,
      isCorrect,
      correctAnswer,
    }),

  setLeaderboard: (leaderboard) =>
    set({
      phase: 'leaderboard',
      leaderboard,
    }),

  setPhase: (phase) => set({ phase }),

  endGame: (finalStats) =>
    set({
      phase: 'ended',
      finalStats,
    }),

  reset: () =>
    set({
      phase: 'waiting',
      gameId: null,
      currentQuestionIndex: 0,
      currentQuestion: null,
      totalQuestions: 0,
      questionTimeLimit: 0,
      timeRemaining: 0,
      leaderboard: [],
      myAnswer: null,
      isCorrect: null,
      correctAnswer: null,
      finalStats: null,
    }),
}));
