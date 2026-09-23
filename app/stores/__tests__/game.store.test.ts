import { useGameStore } from '../game.store';

const initialState = () => ({
  phase: 'waiting' as const,
  gameId: null,
  currentQuestionIndex: 0,
  currentQuestion: null,
  totalQuestions: 0,
  questionTimeLimit: 0,
  timeRemaining: 0,
  leaderboard: [],
  myAnswer: null,
  answerSubmitted: false,
  isCorrect: null,
  correctAnswer: null,
  finalStats: null,
});

const resetStore = () => {
  useGameStore.setState(initialState());
};

const makeQuestion = () =>
  ({
    id: 'q1',
    text: 'What is 2+2?',
    options: ['3', '4', '5'],
  }) as never;

describe('useGameStore', () => {
  beforeEach(() => {
    resetStore();
  });

  describe('initial state', () => {
    it('starts in the waiting phase with no game data', () => {
      expect(useGameStore.getState()).toMatchObject(initialState());
    });
  });

  describe('setGameId', () => {
    it('stores the game id', () => {
      useGameStore.getState().setGameId('game-123');
      expect(useGameStore.getState().gameId).toBe('game-123');
    });
  });

  describe('setTotalQuestions', () => {
    it('stores the total number of questions', () => {
      useGameStore.getState().setTotalQuestions(10);
      expect(useGameStore.getState().totalQuestions).toBe(10);
    });
  });

  describe('startQuestion', () => {
    it('transitions to the question phase and stores the question + timer', () => {
      useGameStore.getState().startQuestion(makeQuestion(), 2, 30);

      const s = useGameStore.getState();
      expect(s.phase).toBe('question');
      expect(s.currentQuestionIndex).toBe(2);
      expect(s.questionTimeLimit).toBe(30);
      expect(s.timeRemaining).toBe(30);
    });

    it('resets answer-related state from a previous question', () => {
      useGameStore.setState({
        myAnswer: 'old-answer',
        answerSubmitted: true,
        isCorrect: true,
        correctAnswer: 'old',
      });

      useGameStore.getState().startQuestion(makeQuestion(), 0, 20);

      const s = useGameStore.getState();
      expect(s.myAnswer).toBeNull();
      expect(s.answerSubmitted).toBe(false);
      expect(s.isCorrect).toBeNull();
      expect(s.correctAnswer).toBeNull();
    });
  });

  describe('updateTimer', () => {
    it('updates the timeRemaining value', () => {
      useGameStore.getState().updateTimer(15);
      expect(useGameStore.getState().timeRemaining).toBe(15);
    });
  });

  describe('submitAnswer', () => {
    it('stores the submitted answer and marks it as submitted', () => {
      useGameStore.getState().submitAnswer('option-b');

      const s = useGameStore.getState();
      expect(s.myAnswer).toBe('option-b');
      expect(s.answerSubmitted).toBe(true);
    });
  });

  describe('revealAnswer', () => {
    it('marks isCorrect=true when myAnswer equals correctAnswer', () => {
      useGameStore.getState().submitAnswer('4');
      useGameStore.getState().revealAnswer('4');

      const s = useGameStore.getState();
      expect(s.phase).toBe('answer-feedback');
      expect(s.correctAnswer).toBe('4');
      expect(s.isCorrect).toBe(true);
    });

    it('marks isCorrect=false when myAnswer differs from correctAnswer', () => {
      useGameStore.getState().submitAnswer('3');
      useGameStore.getState().revealAnswer('4');

      expect(useGameStore.getState().isCorrect).toBe(false);
    });

    it('marks isCorrect=false when no answer was submitted (myAnswer is null)', () => {
      // myAnswer defaults to null
      useGameStore.getState().revealAnswer('4');

      expect(useGameStore.getState().isCorrect).toBe(false);
    });
  });

  describe('setLeaderboard', () => {
    it('transitions to the leaderboard phase and stores leaderboard data', () => {
      const board = [{ id: 'p1', name: 'Alice', score: 100 }] as never;

      useGameStore.getState().setLeaderboard(board);

      const s = useGameStore.getState();
      expect(s.phase).toBe('leaderboard');
      expect(s.leaderboard).toEqual(board);
    });
  });

  describe('setPhase', () => {
    it('changes the current phase', () => {
      useGameStore.getState().setPhase('countdown');
      expect(useGameStore.getState().phase).toBe('countdown');
    });
  });

  describe('endGame', () => {
    it('transitions to the ended phase and stores final stats', () => {
      useGameStore.getState().endGame({ totalQuestions: 10, averageScore: 75 });

      const s = useGameStore.getState();
      expect(s.phase).toBe('ended');
      expect(s.finalStats).toEqual({ totalQuestions: 10, averageScore: 75 });
    });
  });

  describe('reset', () => {
    it('returns the store to its initial state', () => {
      useGameStore.getState().setGameId('game-123');
      useGameStore.getState().setTotalQuestions(10);

      useGameStore.getState().reset();

      expect(useGameStore.getState()).toMatchObject(initialState());
    });
  });
});
