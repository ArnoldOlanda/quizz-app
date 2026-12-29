import { GameGateway } from 'src/game/game.gateway';

// The tests reach into private members (state, timers) on purpose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyGateway = any;

function makeGateway(connectedPlayerIds: string[] = []) {
  const gameService: Record<string, jest.Mock> = {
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
  const gateway = new GameGateway(gameService as never, answerService as never, {} as never) as AnyGateway;
  const emit = jest.fn();
  const fetchSockets = jest
    .fn()
    .mockImplementation(async () => connectedPlayerIds.map((id) => ({ data: { user: { id } } })));
  gateway.server = {
    to: jest.fn().mockReturnValue({ emit }),
    in: jest.fn().mockReturnValue({ fetchSockets }),
  } as never;

  gateway.gameStates.set('g1', {
    roomCode: 'ROOM',
    currentQuestionIndex: 0,
    questionStartTime: new Date(),
    playerAnswers: new Map([
      ['p1', { playerId: 'p1', playerName: 'Ana', points: 0, correctAnswers: 0 }],
      ['p2', { playerId: 'p2', playerName: 'Beto', points: 0, correctAnswers: 0 }],
    ]),
    answeredPlayers: new Set<string>(),
  });

  return { gateway, gameService, answerService, emit };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asPlayer = (extra: Record<string, any> = {}): Record<string, any> => ({
  data: { user: { id: 'p1' } },
  ...extra,
});

const DTO = {
  gameId: 'g1',
  questionId: 'q1',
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
      const socket = asPlayer({ emit: jest.fn() });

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
      const socket = asPlayer({ emit: jest.fn() });

      await gateway.submitAnswer(DTO, socket as never);
      const second = await gateway.submitAnswer(DTO, socket as never);

      expect(second).toEqual({ error: 'Already answered this question' });
      expect(answerService.create).toHaveBeenCalledTimes(1);
    });

    it('reports an unknown game', async () => {
      const { gateway } = makeGateway();

      const result = await gateway.submitAnswer(
        { ...(DTO as object), gameId: 'nope' } as never,
        asPlayer({ emit: jest.fn() }) as never,
      );

      expect(result).toEqual({ error: 'Game not found or not started' });
    });
  });

  describe('auto-advance when every connected player answered', () => {
    const asUser = (id: string) => ({ data: { user: { id } }, emit: jest.fn() });
    const flush = () => new Promise<void>((resolve) => setImmediate(resolve));
    const questionEnded = (emit: jest.Mock) =>
      emit.mock.calls.filter(([event]) => event === 'question-ended');

    it('ends the question as soon as the last connected player answers', async () => {
      jest.useFakeTimers({ doNotFake: ['setImmediate'] });
      const { gateway, emit } = makeGateway(['p1', 'p2']);

      await gateway.submitAnswer(DTO, asUser('p1') as never);
      await flush();
      expect(questionEnded(emit)).toHaveLength(0);

      await gateway.submitAnswer(DTO, asUser('p2') as never);
      await flush();

      expect(questionEnded(emit)).toEqual([['question-ended', { questionNumber: 1 }]]);
      expect(emit).toHaveBeenCalledWith('leaderboard-update', expect.anything());
    });

    it('does not wait for a player who is not connected', async () => {
      jest.useFakeTimers({ doNotFake: ['setImmediate'] });
      const { gateway, emit } = makeGateway(['p1']);

      await gateway.submitAnswer(DTO, asUser('p1') as never);
      await flush();

      expect(questionEnded(emit)).toHaveLength(1);
    });

    it('keeps the question open when nobody is connected to confirm the answers', async () => {
      jest.useFakeTimers({ doNotFake: ['setImmediate'] });
      const { gateway, emit } = makeGateway([]);

      await gateway.submitAnswer(DTO, asUser('p1') as never);
      await flush();

      expect(questionEnded(emit)).toHaveLength(0);
    });

    it('closes a question only once even if it ends twice', async () => {
      jest.useFakeTimers({ doNotFake: ['setImmediate'] });
      const { gateway, emit } = makeGateway(['p1']);

      await Promise.all([gateway.endQuestion('g1', 'ROOM'), gateway.endQuestion('g1', 'ROOM')]);

      expect(questionEnded(emit)).toHaveLength(1);
      expect(gateway.gameStates.get('g1').currentQuestionIndex).toBe(1);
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

      await gateway.submitAnswer(DTO, asPlayer({ emit: jest.fn() }) as never);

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

      await gateway.submitAnswer(DTO, asPlayer({ emit: jest.fn() }) as never);
      await gateway.endGameFlow('g1', 'ROOM');

      expect(emit).toHaveBeenCalledWith('game-ended', expect.anything());
    });
  });

  describe('reconnectToGame', () => {
    it('does not expose the running score or leaderboard points', async () => {
      const { gateway } = makeGateway();
      const socket = asPlayer({ join: jest.fn(), emit: jest.fn() });

      await gateway.reconnectToGame({ gameId: 'g1' } as never, socket as never);

      expect(socket.emit).toHaveBeenCalledWith('game-state-sync', {
        currentQuestion: 1,
        totalQuestions: 2,
        leaderboard: [{ playerId: 'p1', playerName: 'Ana', rank: 1 }],
      });
    });
  });
});

describe('GameGateway identity and host checks', () => {
  const stranger = { data: { user: { id: 'intruder' } }, emit: jest.fn(), join: jest.fn() };

  it('submit-answer ignores a playerId in the payload and scores the socket user', async () => {
    const { gateway, gameService } = makeGateway();

    await gateway.submitAnswer({ ...(DTO as object), playerId: 'p2' } as never, asPlayer({ emit: jest.fn() }) as never);

    expect(gameService.submitAnswer).toHaveBeenCalledWith('g1', 'q1', 'p1', 'A', 3);
  });

  it('submit-answer refuses a socket user who is not a player of that game', async () => {
    const { gateway, gameService, answerService } = makeGateway();

    const result = await gateway.submitAnswer({ ...(DTO as object), playerId: 'p1' } as never, stranger as never);

    expect(result).toEqual({ error: 'Not a player in this game' });
    expect(gameService.submitAnswer).not.toHaveBeenCalled();
    expect(answerService.create).not.toHaveBeenCalled();
    expect(gateway.gameStates.get('g1').answeredPlayers.size).toBe(0);
  });

  it('submit-answer refuses an unauthenticated socket', async () => {
    const { gateway, gameService } = makeGateway();

    const result = await gateway.submitAnswer(DTO, { emit: jest.fn(), data: {} } as never);

    expect(result).toEqual({ error: 'Unauthorized' });
    expect(gameService.submitAnswer).not.toHaveBeenCalled();
  });

  it('reconnect-to-game refuses a non-player even if the payload names a real player', async () => {
    const { gateway } = makeGateway();
    const socket = { ...stranger, join: jest.fn(), emit: jest.fn() };

    const result = await gateway.reconnectToGame({ gameId: 'g1', playerId: 'p1' } as never, socket as never);

    expect(result).toEqual({ error: 'Not a player in this game' });
    expect(socket.join).not.toHaveBeenCalled();
    expect(socket.emit).not.toHaveBeenCalled();
  });

  describe('create-game', () => {
    const dto = { roomId: 'r1', quizId: 'q1' } as never;

    it('lets the room host create the game', async () => {
      const { gateway, gameService, emit } = makeGateway();
      gameService.getHostIdOfRoom = jest.fn().mockResolvedValue('host');
      gameService.create = jest.fn().mockResolvedValue({ id: 'g9', room: { roomCode: 'ROOM' } });

      const result = await gateway.create(dto, { data: { user: { id: 'host' } } } as never);

      expect(gameService.getHostIdOfRoom).toHaveBeenCalledWith('r1');
      expect(result).toEqual({ id: 'g9', room: { roomCode: 'ROOM' } });
      expect(emit).toHaveBeenCalledWith('game-created', result);
    });

    it('rejects a non-host without creating anything', async () => {
      const { gateway, gameService, emit } = makeGateway();
      gameService.getHostIdOfRoom = jest.fn().mockResolvedValue('host');
      gameService.create = jest.fn();

      const result = await gateway.create(dto, stranger as never);

      expect(result).toEqual({ error: 'Only the host can do this' });
      expect(gameService.create).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
    });
  });

  describe('start-game', () => {
    const started = {
      id: 'g2',
      room: { roomCode: 'ROOM', players: [{ id: 'p1', name: 'Ana' }] },
      quiz: { id: 'q', name: 'Quiz', difficulty: 'easy', questions: [{}] },
    };

    it('lets the host of the game room start it', async () => {
      jest.useFakeTimers();
      const { gateway, gameService, emit } = makeGateway();
      gameService.getHostIdOfGame = jest.fn().mockResolvedValue('host');
      gameService.startGame = jest.fn().mockResolvedValue(started);

      const result = await gateway.startGame('g2', { data: { user: { id: 'host' } } } as never);

      expect(gameService.getHostIdOfGame).toHaveBeenCalledWith('g2');
      expect(result).toBe(started);
      expect(gateway.gameStates.has('g2')).toBe(true);
      expect(emit).toHaveBeenCalledWith('game-started', expect.objectContaining({ gameId: 'g2' }));
      jest.clearAllTimers();
    });

    it('rejects a non-host: no state, no emission', async () => {
      const { gateway, gameService, emit } = makeGateway();
      gameService.getHostIdOfGame = jest.fn().mockResolvedValue('host');
      gameService.startGame = jest.fn();

      const result = await gateway.startGame('g2', stranger as never);

      expect(result).toEqual({ error: 'Only the host can do this' });
      expect(gameService.startGame).not.toHaveBeenCalled();
      expect(gateway.gameStates.has('g2')).toBe(false);
      expect(emit).not.toHaveBeenCalled();
    });
  });
});
