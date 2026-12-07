import { create } from 'zustand';
import type {
  LeaderboardEntry,
  LeaderboardPosition,
  GameQuestion,
} from '@/types';

export type GamePhase =
  | 'waiting'
  | 'countdown'
  | 'question'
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
  /** Live ranking: positions only, points are revealed at the end. */
  positions: LeaderboardPosition[];
  /** Final leaderboard, with points, set when the game ends. */
  leaderboard: LeaderboardEntry[];
  myAnswer: string | null;
  answerSubmitted: boolean;
  /** The question stopped accepting answers. No outcome is kept. */
  questionClosed: boolean;
  /** Every question of the game received so far, for the final review. */
  gameQuestions: GameQuestion[];
  finalStats: {
    totalQuestions: number;
    averageScore: number;
  } | null;

  setGameId: (gameId: string) => void;
  setTotalQuestions: (total: number) => void;
  startQuestion: (question: GameQuestion, index: number, timeLimit: number) => void;
  updateTimer: (timeRemaining: number) => void;
  submitAnswer: (answer: string) => void;
  closeQuestion: () => void;
  setPositions: (positions: LeaderboardPosition[]) => void;
  setFinalLeaderboard: (leaderboard: LeaderboardEntry[]) => void;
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
  positions: [],
  leaderboard: [],
  myAnswer: null,
  answerSubmitted: false,
  questionClosed: false,
  gameQuestions: [],
  finalStats: null,

  setGameId: (gameId) =>
    set((state) =>
      state.gameId === gameId ? { gameId } : { gameId, gameQuestions: [] }
    ),

  setTotalQuestions: (totalQuestions) => set({ totalQuestions }),

  startQuestion: (question, index, timeLimit) =>
    set((state) => ({
      phase: 'question',
      currentQuestion: question,
      currentQuestionIndex: index,
      questionTimeLimit: timeLimit,
      timeRemaining: timeLimit,
      myAnswer: null,
      answerSubmitted: false,
      questionClosed: false,
      gameQuestions: state.gameQuestions.some((q) => q.id === question.id)
        ? state.gameQuestions
        : [...state.gameQuestions, question],
    })),

  updateTimer: (timeRemaining) => set({ timeRemaining }),

  submitAnswer: (answer) =>
    set({
      myAnswer: answer,
      answerSubmitted: true,
    }),

  closeQuestion: () => set({ questionClosed: true }),

  setPositions: (positions) =>
    set({
      phase: 'leaderboard',
      positions,
    }),

  setFinalLeaderboard: (leaderboard) => set({ leaderboard }),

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
      positions: [],
      leaderboard: [],
      myAnswer: null,
      answerSubmitted: false,
      questionClosed: false,
      gameQuestions: [],
      finalStats: null,
    }),
}));
