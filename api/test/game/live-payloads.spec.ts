import {
  toGameStateSyncPayload,
  toPositionsLeaderboard,
  toQuestionEndedPayload,
} from 'src/game/live-payloads';

const FULL_LEADERBOARD = [
  {
    playerId: 'p1',
    playerName: 'Ana',
    points: 1450,
    correctAnswers: 3,
    rank: 1,
    medal: 'gold',
  },
  {
    playerId: 'p2',
    playerName: 'Beto',
    points: 0,
    correctAnswers: 0,
    rank: 2,
    medal: 'silver',
  },
];

describe('live payloads (no correctness leaks mid-game)', () => {
  describe('toQuestionEndedPayload', () => {
    it('carries only the question number', () => {
      expect(toQuestionEndedPayload(4)).toEqual({ questionNumber: 4 });
    });
  });

  describe('toPositionsLeaderboard', () => {
    it('keeps only playerId, playerName and rank for every entry', () => {
      expect(toPositionsLeaderboard(FULL_LEADERBOARD)).toEqual([
        { playerId: 'p1', playerName: 'Ana', rank: 1 },
        { playerId: 'p2', playerName: 'Beto', rank: 2 },
      ]);
    });

    it('does not expose points, correct answers or medals', () => {
      for (const entry of toPositionsLeaderboard(FULL_LEADERBOARD)) {
        expect(Object.keys(entry).sort()).toEqual([
          'playerId',
          'playerName',
          'rank',
        ]);
      }
    });

    it('does not mutate the input', () => {
      const input = FULL_LEADERBOARD.map((e) => ({ ...e }));
      toPositionsLeaderboard(input);
      expect(input).toEqual(FULL_LEADERBOARD);
    });
  });

  describe('toGameStateSyncPayload', () => {
    it('keeps the progress and the positions but no running score', () => {
      const payload = toGameStateSyncPayload({
        currentQuestion: 2,
        totalQuestions: 5,
        yourScore: 900,
        leaderboard: FULL_LEADERBOARD,
      });

      expect(payload).toEqual({
        currentQuestion: 2,
        totalQuestions: 5,
        leaderboard: [
          { playerId: 'p1', playerName: 'Ana', rank: 1 },
          { playerId: 'p2', playerName: 'Beto', rank: 2 },
        ],
      });
      expect(payload).not.toHaveProperty('yourScore');
    });
  });
});
