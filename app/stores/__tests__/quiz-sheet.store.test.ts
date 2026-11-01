import { useQuizSheetStore } from '../quiz-sheet.store';

/**
 * The store is the only way the host opens the details sheet, so its
 * transitions are the contract between the host and the sheet. The suite
 * drives it through its public API only.
 */

const resetStore = () => {
  useQuizSheetStore.setState({ mode: null, quizId: null });
};

describe('useQuizSheetStore', () => {
  beforeEach(() => {
    resetStore();
  });

  it('starts closed and without a quiz', () => {
    expect(useQuizSheetStore.getState().mode).toBeNull();
    expect(useQuizSheetStore.getState().quizId).toBeNull();
  });

  it('opens in create mode and clears the quiz id', () => {
    useQuizSheetStore.setState({ mode: 'edit', quizId: 'quiz-1' });

    useQuizSheetStore.getState().openCreate();

    expect(useQuizSheetStore.getState().mode).toBe('create');
    expect(useQuizSheetStore.getState().quizId).toBeNull();
  });

  it('opens in edit mode keeping the quiz id', () => {
    useQuizSheetStore.getState().openEdit('quiz-42');

    expect(useQuizSheetStore.getState().mode).toBe('edit');
    expect(useQuizSheetStore.getState().quizId).toBe('quiz-42');
  });

  it('closes and clears the mode and the quiz id', () => {
    useQuizSheetStore.getState().openEdit('quiz-42');

    useQuizSheetStore.getState().close();

    expect(useQuizSheetStore.getState().mode).toBeNull();
    expect(useQuizSheetStore.getState().quizId).toBeNull();
  });
});
