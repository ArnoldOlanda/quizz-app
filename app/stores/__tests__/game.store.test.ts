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
  questionClosed: false,
  positions: [],
  gameQuestions: [],
  finalStats: null,
});

const resetStore = () => {
  useGameStore.setState(initialState());
};

const makeQuestion = (id = 'q1') =>
  ({
    id,
    question: 'What is 2+2?',
    optionA: '3',
    optionB: '4',
    optionC: '5',
    optionD: '6',
    answer: '',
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

  describe('setGameId questions', () => {
    it('forgets the questions of a previous game when the game changes', () => {
      useGameStore.getState().setGameId('g1');
      useGameStore.getState().startQuestion(makeQuestion(), 0, 30);
      useGameStore.getState().setGameId('g1');
      expect(useGameStore.getState().gameQuestions).toHaveLength(1);

      useGameStore.getState().setGameId('g2');
      expect(useGameStore.getState().gameQuestions).toEqual([]);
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
        questionClosed: true,
      });

      useGameStore.getState().startQuestion(makeQuestion(), 0, 20);

      const s = useGameStore.getState();
      expect(s.myAnswer).toBeNull();
      expect(s.answerSubmitted).toBe(false);
      expect(s.questionClosed).toBe(false);
    });

    it('remembers every question of the game once, in order', () => {
      const { startQuestion } = useGameStore.getState();
      startQuestion(makeQuestion('q1'), 0, 30);
      startQuestion(makeQuestion('q2'), 1, 30);
      startQuestion(makeQuestion('q1'), 0, 30);

      expect(useGameStore.getState().gameQuestions.map((q) => q.id)).toEqual([
        'q1',
        'q2',
      ]);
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

  describe('closeQuestion', () => {
    it('closes the input without revealing any outcome', () => {
      useGameStore.getState().submitAnswer('B');
      useGameStore.getState().closeQuestion();

      const s = useGameStore.getState();
      expect(s.questionClosed).toBe(true);
      expect(s.phase).toBe('waiting');
      expect(s.myAnswer).toBe('B');
      expect(s).not.toHaveProperty('isCorrect');
      expect(s).not.toHaveProperty('correctAnswer');
      expect(s).not.toHaveProperty('revealAnswer');
    });
  });

  describe('setPositions', () => {
    it('transitions to the leaderboard phase and stores positions only', () => {
      const positions = [{ playerId: 'p1', playerName: 'Alice', rank: 1 }];

      useGameStore.getState().setPositions(positions);

      const s = useGameStore.getState();
      expect(s.phase).toBe('leaderboard');
      expect(s.positions).toEqual(positions);
      expect(s.leaderboard).toEqual([]);
    });
  });

  describe('setFinalLeaderboard', () => {
    it('stores the final leaderboard without changing the phase', () => {
      const board = [
        { playerId: 'p1', playerName: 'Alice', points: 10, correctAnswers: 1, rank: 1, medal: 'gold' },
      ] as never;

      useGameStore.getState().endGame({ totalQuestions: 1, averageScore: 10 });
      useGameStore.getState().setFinalLeaderboard(board);

      const s = useGameStore.getState();
      expect(s.phase).toBe('ended');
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
      useGameStore.getState().startQuestion(makeQuestion(), 0, 30);
      useGameStore.getState().closeQuestion();

      useGameStore.getState().reset();

      expect(useGameStore.getState()).toMatchObject(initialState());
    });
  });
});
