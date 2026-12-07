import { GameGateway } from 'src/game/game.gateway';

// The tests reach into private members (state, timers) on purpose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGateway = any;

function makeGateway() {
  const gameService = {
    submitAnswer: jest.fn().mockResolvedValue({ isCorrect: true, points: 1450 }),
    getGameState: jest.fn().mockResolvedValue({
      quiz: { questions: [{ id: 'q1', answer: 'A' }, { id: 'q2', answer: 'B' }] },
      room: { roomCode: 'ROOM' },
    }),
    calculateLeaderboard: jest.fn().mockResolvedValue([
      { playerId: 'p1', playerName: 'Ana', points: 1450, correctAnswers: 1, rank: 1, medal: 'gold' },
    ]),
    endGame: jest.fn().mockResolvedValue({
      id: 'g1',
      endedAt: new Date('2026-01-01T00:00:00.000Z'),
      quiz: { questions: [{}, {}] },
    }),
  };
  const answerService = { create: jest.fn().mockResolvedValue(undefined) };
  const gateway = new GameGateway(gameService as never, answerService as never) as AnyGateway;
  const emit = jest.fn();
  gateway.server = { to: jest.fn().mockReturnValue({ emit }) } as never;

  gateway.gameStates.set('g1', {
    currentQuestionIndex: 0,
    questionStartTime: new Date(),
    playerAnswers: new Map([
      ['p1', { playerId: 'p1', playerName: 'Ana', points: 0, correctAnswers: 0 }],
    ]),
    answeredPlayers: new Set<string>(),
  });

  return { gateway, gameService, answerService, emit };
}

const DTO = {
  gameId: 'g1',
  questionId: 'q1',
  playerId: 'p1',
  selectedOption: 'A',
  timeElapsed: 3,
} as never;

describe('GameGateway', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('submitAnswer', () => {
    it('keeps its behavior: scores, persists, confirms to the player and returns success', async () => {
      const { gateway, gameService, answerService } = makeGateway();
      const socket = { emit: jest.fn() };

      const result = await gateway.submitAnswer(DTO, socket as never);

      expect(result).toEqual({ success: true });
      expect(gameService.submitAnswer).toHaveBeenCalledWith('g1', 'q1', 'p1', 'A', 3);
      expect(answerService.create).toHaveBeenCalledWith({
        gameId: 'g1',
        questionId: 'q1',
        userId: 'p1',
        answer: 'A',
        isCorrect: true,
        responseTime: 3,
      });
      expect(socket.emit).toHaveBeenCalledWith('answer-received', {
        questionId: 'q1',
        received: true,
      });
      expect(gateway.gameStates.get('g1').playerAnswers.get('p1')).toMatchObject({
        points: 1450,
        correctAnswers: 1,
      });
    });

    it('rejects a second answer from the same player without saving it', async () => {
      const { gateway, answerService } = makeGateway();
      const socket = { emit: jest.fn() };

      await gateway.submitAnswer(DTO, socket as never);
      const second = await gateway.submitAnswer(DTO, socket as never);

      expect(second).toEqual({ error: 'Already answered this question' });
      expect(answerService.create).toHaveBeenCalledTimes(1);
    });

    it('reports an unknown game', async () => {
      const { gateway } = makeGateway();

      const result = await gateway.submitAnswer(
        { ...(DTO as object), gameId: 'nope' } as never,
        { emit: jest.fn() } as never,
      );

      expect(result).toEqual({ error: 'Game not found or not started' });
    });
  });

  describe('endQuestion', () => {
    it('reveals no correctness and no scores mid-game', async () => {
      jest.useFakeTimers();
      const { gateway, emit } = makeGateway();

      await gateway.endQuestion('g1', 'ROOM');

      expect(emit).toHaveBeenCalledWith('question-ended', { questionNumber: 1 });
      expect(emit).toHaveBeenCalledWith('leaderboard-update', {
        questionNumber: 1,
        leaderboard: [{ playerId: 'p1', playerName: 'Ana', rank: 1 }],
      });
    });
  });

  describe('endGameFlow', () => {
    it('waits for the pending answer saves before emitting game-ended', async () => {
      const { gateway, answerService, emit } = makeGateway();
      let finishSave!: () => void;
      answerService.create.mockReturnValue(
        new Promise<void>((resolve) => {
          finishSave = resolve;
        }),
      );

      await gateway.submitAnswer(DTO, { emit: jest.fn() } as never);

      const ending = gateway.endGameFlow('g1', 'ROOM');
      await new Promise((r) => setImmediate(r));

      expect(emit).not.toHaveBeenCalledWith('game-ended', expect.anything());

      finishSave();
      await ending;

      expect(emit).toHaveBeenCalledWith(
        'game-ended',
        expect.objectContaining({
          finalLeaderboard: [expect.objectContaining({ points: 1450, correctAnswers: 1 })],
        }),
      );
    });

    it('still ends the game when a save failed', async () => {
      const { gateway, answerService, emit } = makeGateway();
      answerService.create.mockRejectedValue(new Error('db down'));
      jest.spyOn(gateway.logger, 'error').mockImplementation(() => undefined);

      await gateway.submitAnswer(DTO, { emit: jest.fn() } as never);
      await gateway.endGameFlow('g1', 'ROOM');

      expect(emit).toHaveBeenCalledWith('game-ended', expect.anything());
    });
  });

  describe('reconnectToGame', () => {
    it('does not expose the running score or leaderboard points', async () => {
      const { gateway } = makeGateway();
      const socket = { join: jest.fn(), emit: jest.fn() };

      await gateway.reconnectToGame({ gameId: 'g1', playerId: 'p1' } as never, socket as never);

      expect(socket.emit).toHaveBeenCalledWith('game-state-sync', {
        currentQuestion: 1,
        totalQuestions: 2,
        leaderboard: [{ playerId: 'p1', playerName: 'Ana', rank: 1 }],
      });
    });
  });
});
