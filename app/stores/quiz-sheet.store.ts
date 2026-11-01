import { create } from 'zustand';

/**
 * Store of the quiz details sheet.
 *
 * The sheet is presented from a single host, so the library and the quiz
 * picker open the same sheet through the same two calls. The store holds
 * only what the sheet needs to know: the mode it is in and the quiz it is
 * editing. It owns no data of its own — the sheet loads the quiz.
 */

export type QuizSheetMode = 'create' | 'edit' | null;

interface QuizSheetState {
  /** What the sheet is doing, or `null` when it is closed. */
  mode: QuizSheetMode;
  /** The quiz the sheet edits, or `null` outside the edit mode. */
  quizId: string | null;
  /** Opens the sheet to create a quiz. */
  openCreate: () => void;
  /** Opens the sheet to edit the given quiz. */
  openEdit: (quizId: string) => void;
  /** Closes the sheet. */
  close: () => void;
}

export const useQuizSheetStore = create<QuizSheetState>((set) => ({
  mode: null,
  quizId: null,

  openCreate: () => set({ mode: 'create', quizId: null }),

  openEdit: (quizId) => set({ mode: 'edit', quizId }),

  close: () => set({ mode: null, quizId: null }),
}));
