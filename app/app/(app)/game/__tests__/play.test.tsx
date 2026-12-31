import fs from 'fs';
import path from 'path';

import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import {
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import PlayScreen from '../play';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import { AnswerOption as AnswerOptionValue, RoomStatus } from '@/types';
import { colors, spacing } from '@/constants/design-system';

const mockEmit = jest.fn();
const mockRouterPush = jest.fn();
const mockRouterReplace = jest.fn();
const mockSocketHandlers: Record<string, (data: unknown) => void> = {};
const mockPlaySoundEffect = jest.fn();
const mockUseBackgroundMusic = jest.fn();

jest.mock('@/hooks/use-audio', () => ({
  playSoundEffect: (...args: unknown[]) => mockPlaySoundEffect(...args),
  useBackgroundMusic: (...args: unknown[]) => mockUseBackgroundMusic(...args),
}));

jest.mock('@/hooks/use-socket', () => ({
  useSocket: () => ({
    emit: (...args: unknown[]) => mockEmit(...args),
    on: (event: string, callback: (data: unknown) => void) => {
      mockSocketHandlers[event] = callback;
      return () => {
        delete mockSocketHandlers[event];
      };
    },
  }),
}));

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockRouterPush(...args),
    replace: (...args: unknown[]) => mockRouterReplace(...args),
  },
  useIsFocused: () => true,
}));

jest.mock('react-native-safe-area-context', () => {
  const safeAreaMock = jest.requireActual<{ default: unknown }>(
    'react-native-safe-area-context/jest/mock'
  );

  return safeAreaMock.default;
});

const INSETS = { top: 47, right: 0, bottom: 34, left: 0 };

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: INSETS,
};

const EMOJI_PATTERN =
  /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/u;

const USER = {
  id: 'user-1',
  name: 'Ana',
  email: 'ana@example.com',
  avatar: null,
  isActive: true,
  isSocialLogin: false,
  socialProvider: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const ROOM = {
  id: 'room-1',
  roomCode: 'ABCD1234',
  status: RoomStatus.WAITING,
  host: { id: 'user-1', name: 'Ana', email: 'ana@example.com' },
  players: [
    { id: 'user-1', name: 'Ana' },
    { id: 'user-2', name: 'Beto' },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const QUESTION = {
  id: 'question-1',
  question: '¿Cuál es la capital de Francia?',
  optionA: 'París',
  optionB: 'Lyon',
  optionC: 'Marsella',
  optionD: 'Niza',
  answer: '',
};

const POSITIONS = [
  { playerId: 'user-1', playerName: 'Ana', rank: 1 },
  { playerId: 'user-2', playerName: 'Beto', rank: 2 },
];

const FINAL_LEADERBOARD = [
  {
    playerId: 'user-1',
    playerName: 'Ana',
    points: 40,
    correctAnswers: 3,
    rank: 1,
    medal: 'gold' as const,
  },
  {
    playerId: 'user-2',
    playerName: 'Beto',
    points: 30,
    correctAnswers: 2,
    rank: 2,
    medal: 'silver' as const,
  },
];

function renderPlay() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PlayScreen />
    </SafeAreaProvider>
  );
}

/** Nothing on the live round may say whether an answer was right or wrong. */
function expectNoOutcome() {
  for (const text of [
    'Correcto',
    'Incorrecto',
    'Correcta',
    'Incorrecta',
    'Se acabó el tiempo',
  ]) {
    expect(screen.queryByText(text)).toBeNull();
  }
  expect(screen.queryByText(/La respuesta correcta era/)).toBeNull();
}

function styleOf(element: ReactTestInstance): ViewStyle & TextStyle {
  return StyleSheet.flatten(
    element.props.style as StyleProp<ViewStyle & TextStyle>
  ) as ViewStyle & TextStyle;
}

function sourceOfScreen(): string {
  return fs.readFileSync(path.join(__dirname, '..', 'play.tsx'), 'utf8');
}

describe('PlayScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    for (const key of Object.keys(mockSocketHandlers)) {
      delete mockSocketHandlers[key];
    }

    mockEmit.mockResolvedValue(undefined);

    useAuthStore.setState({ user: USER });
    useRoomStore.setState({ room: ROOM, gameId: 'game-1' });
    useGameStore.setState({
      phase: 'question',
      gameId: 'game-1',
      currentQuestion: QUESTION,
      currentQuestionIndex: 1,
      totalQuestions: 10,
      questionTimeLimit: 20,
      timeRemaining: 12,
      myAnswer: null,
      answerSubmitted: false,
      questionClosed: false,
      positions: [],
      leaderboard: [],
      gameQuestions: [],
    });
  });

  it('shows the round position and the remaining time in one rail', () => {
    renderPlay();

    expect(screen.getByText('Pregunta 2 de 10')).toBeTruthy();
    expect(screen.getByText('0:12 de 0:20')).toBeTruthy();
  });

  it('reads the round rail and the screen ground from the design tokens', () => {
    renderPlay();

    const fill = styleOf(screen.getByTestId('ronda-rail-fill'));
    expect(fill.backgroundColor).toBe(colors.accent);
    expect(styleOf(screen.getByTestId('play-root')).backgroundColor).toBe(
      colors.canvas
    );
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderPlay();

    expect(styleOf(screen.getByTestId('play-top')).paddingTop).toBe(
      INSETS.top + spacing.md
    );
  });

  it('renders the four options with their letter and their text', () => {
    renderPlay();

    const options = screen.getAllByRole('button');
    expect(options).toHaveLength(4);

    expect(
      screen.getByRole('button', { name: 'Opción A: París' })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Opción B: Lyon' })
    ).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('Marsella')).toBeTruthy();
  });

  it('emits the answer with the exact payload when an option is pressed', async () => {
    renderPlay();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: /Opción B: Lyon/ }));
      await Promise.resolve();
    });

    expect(mockEmit).toHaveBeenCalledTimes(1);

    const [event, payload] = mockEmit.mock.calls[0];
    expect(event).toBe('submit-answer');
    expect(payload).toEqual({
      gameId: 'game-1',
      questionId: 'question-1',
      selectedOption: AnswerOptionValue.B,
      timeElapsed: expect.any(Number),
    });
    expect(Number.isInteger(payload.timeElapsed)).toBe(true);
  });

  it('sends the whole seconds elapsed since the question started', async () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1_000_000);
    renderPlay();

    act(() => {
      mockSocketHandlers['question-started']({
        questionNumber: 1,
        totalQuestions: 10,
        question: {
          id: 'question-1',
          text: QUESTION.question,
          options: [
            QUESTION.optionA,
            QUESTION.optionB,
            QUESTION.optionC,
            QUESTION.optionD,
          ],
          timeLimit: 20,
        },
      });
    });

    now.mockReturnValue(1_000_000 + 7_900);

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: /Opción B: Lyon/ }));
      await Promise.resolve();
    });
    now.mockRestore();

    expect(mockEmit.mock.calls[0][1].timeElapsed).toBe(7);
  });

  it('does not emit a second answer once the answer was submitted', async () => {
    renderPlay();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Opción B: Lyon' }));
      await Promise.resolve();
    });

    expect(mockEmit).toHaveBeenCalledTimes(1);

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: /Opción B: Lyon/ }));
      await Promise.resolve();
    });

    expect(mockEmit).toHaveBeenCalledTimes(1);
  });

  it('shows the waiting state while there is no question yet', () => {
    useGameStore.setState({
      phase: 'waiting',
      currentQuestion: null,
      currentQuestionIndex: 0,
    });

    renderPlay();

    expect(screen.getByText('Preparando pregunta...')).toBeTruthy();
  });

  it('confirms the submitted answer without revealing any outcome', () => {
    useGameStore.setState({ answerSubmitted: true, myAnswer: AnswerOptionValue.A });

    renderPlay();

    const notice = screen.getByTestId('answer-submitted');
    expect(within(notice).getByText('Respuesta enviada')).toBeTruthy();
    expect(
      within(notice).queryByText(
        'Los resultados se muestran al final de la partida.'
      )
    ).toBeNull();
    expectNoOutcome();
  });

  it('tells the player who answered that the others are still answering', () => {
    useGameStore.setState({ answerSubmitted: true, myAnswer: AnswerOptionValue.A });

    renderPlay();

    expect(
      within(screen.getByTestId('answer-submitted')).getByText(
        'Esperando que los demás jugadores respondan'
      )
    ).toBeTruthy();
  });

  it('drops the waiting message once the question closed', () => {
    useGameStore.setState({
      answerSubmitted: true,
      questionClosed: true,
      myAnswer: AnswerOptionValue.A,
    });

    renderPlay();

    expect(screen.queryByText('Esperando que los demás jugadores respondan')).toBeNull();
    expect(screen.getByText('Respuesta enviada')).toBeTruthy();
  });

  it('shows no waiting message before the player answers', () => {
    renderPlay();

    expect(screen.queryByText('Esperando que los demás jugadores respondan')).toBeNull();
  });

  it('marks the submitted answer with a check on the success surface', () => {
    useGameStore.setState({ answerSubmitted: true, myAnswer: AnswerOptionValue.A });

    renderPlay();

    const notice = screen.getByTestId('answer-submitted');
    expect(within(notice).getByTestId('answer-submitted-check')).toBeTruthy();
    expect(StyleSheet.flatten(notice.props.style)).toMatchObject({
      backgroundColor: colors.successSurface,
    });
  });

  it('keeps the time-out notice neutral, without the check', () => {
    useGameStore.setState({
      answerSubmitted: false,
      questionClosed: true,
      myAnswer: null,
    });

    renderPlay();

    const notice = screen.getByTestId('answer-submitted');
    expect(within(notice).getByText('Tiempo agotado')).toBeTruthy();
    expect(within(notice).queryByTestId('answer-submitted-check')).toBeNull();
    expect(StyleSheet.flatten(notice.props.style)).toMatchObject({
      backgroundColor: colors.surface,
    });
  });

  it('keeps the options neutral after answering: only the pick is marked', () => {
    useGameStore.setState({ answerSubmitted: true, myAnswer: AnswerOptionValue.B });

    renderPlay();

    expect(screen.queryByText('Correcta')).toBeNull();
    expect(screen.queryByText('Incorrecta')).toBeNull();
    expect(
      screen.getByRole('button', { name: /Opción B: Lyon/ })
    ).toBeTruthy();
  });

  it('stores the question it receives for the final review', () => {
    renderPlay();

    act(() => {
      mockSocketHandlers['question-started']?.({
        questionNumber: 3,
        question: {
          id: 'question-9',
          text: '¿2+2?',
          options: ['3', '4', '5', '6'],
          timeLimit: 30,
        },
        timeRemaining: 30,
      });
    });

    expect(useGameStore.getState().gameQuestions).toEqual([
      {
        id: 'question-9',
        question: '¿2+2?',
        optionA: '3',
        optionB: '4',
        optionC: '5',
        optionD: '6',
        answer: '',
      },
    ]);
  });

  it('ends the input on question-ended without revealing the outcome', () => {
    useGameStore.setState({ answerSubmitted: true, myAnswer: AnswerOptionValue.B });

    renderPlay();

    act(() => {
      mockSocketHandlers['question-ended']?.({ questionNumber: 2 });
    });

    expect(useGameStore.getState().questionClosed).toBe(true);
    expect(useGameStore.getState().phase).toBe('question');
    expect(screen.getByText('Respuesta enviada')).toBeTruthy();
    expectNoOutcome();
  });

  it('writes a neutral timeout when the question closed without an answer', () => {
    renderPlay();

    act(() => {
      mockSocketHandlers['question-ended']?.({ questionNumber: 2 });
    });

    expect(screen.getByText('Tiempo agotado')).toBeTruthy();
    expectNoOutcome();
  });

  it('does not emit an answer once the question closed', async () => {
    useGameStore.setState({ questionClosed: true });

    renderPlay();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: /Opción B: Lyon/ }));
      await Promise.resolve();
    });

    expect(mockEmit).not.toHaveBeenCalled();
  });

  it('shows the live ranking with written positions only: no points, no correct counts, no medals', () => {
    renderPlay();

    act(() => {
      mockSocketHandlers['leaderboard-update']?.({
        questionNumber: 2,
        leaderboard: POSITIONS,
      });
    });

    expect(screen.getByText('#1')).toBeTruthy();
    expect(screen.getByText('#2')).toBeTruthy();
    expect(screen.getByText('Ana (tú)')).toBeTruthy();
    expect(screen.getByText('Beto')).toBeTruthy();
    expect(screen.queryByText(/pts/)).toBeNull();
    expect(screen.queryByText(/correctas/)).toBeNull();
    expect(screen.queryByText('40')).toBeNull();
  });

  it('marks the player own row with the accent zone', () => {
    useGameStore.setState({ phase: 'leaderboard', positions: POSITIONS });

    renderPlay();

    const ownRow = screen.getByTestId('leaderboard-row-user-1');
    const otherRow = screen.getByTestId('leaderboard-row-user-2');

    expect(styleOf(ownRow).backgroundColor).toBe(colors.accentSurface);
    expect(styleOf(otherRow).backgroundColor).not.toBe(colors.accentSurface);
  });

  it('opens the results route when the game ends', () => {
    renderPlay();

    act(() => {
      mockSocketHandlers['game-ended']?.({
        gameId: 'game-1',
        endedAt: '2026-01-01T00:00:00.000Z',
        finalLeaderboard: FINAL_LEADERBOARD,
        statistics: { totalQuestions: 10, averageScore: 70 },
      });
    });

    expect(mockRouterPush).toHaveBeenCalledWith('/(app)/game/results');
    expect(useGameStore.getState().phase).toBe('ended');
    expect(useGameStore.getState().leaderboard).toEqual(FINAL_LEADERBOARD);
  });

  it('leaves the round when there is no room or no game to play', () => {
    useRoomStore.setState({ room: null });

    renderPlay();

    expect(mockRouterReplace).toHaveBeenCalledWith('/(app)');
  });

  it('reports a failed answer emission on the console', async () => {
    const errorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const failure = new Error('socket down');
    mockEmit.mockRejectedValue(failure);

    renderPlay();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: /Opción B: Lyon/ }));
      await Promise.resolve();
    });

    expect(errorSpy).toHaveBeenCalledWith('Error submitting answer:', failure);

    errorSpy.mockRestore();
  });

  describe('sound', () => {
    it('plays the question music while the round is on screen', () => {
      renderPlay();

      expect(mockUseBackgroundMusic).toHaveBeenCalledWith('question');
    });

    it('plays the lock effect once when the player answers', async () => {
      renderPlay();

      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: /Opción B: Lyon/ }));
        await Promise.resolve();
      });

      expect(mockPlaySoundEffect).toHaveBeenCalledTimes(1);
      expect(mockPlaySoundEffect).toHaveBeenCalledWith('answerLocked');
    });

    it('plays nothing for an answer that is not accepted', async () => {
      useGameStore.setState({ questionClosed: true });
      renderPlay();

      await act(async () => {
        fireEvent.press(screen.getByRole('button', { name: /Opción B: Lyon/ }));
        await Promise.resolve();
      });

      expect(mockPlaySoundEffect).not.toHaveBeenCalled();
    });

    it('plays the start effect when a question starts', () => {
      renderPlay();

      act(() => {
        mockSocketHandlers['question-started']?.({
          questionNumber: 3,
          question: {
            id: 'question-9',
            text: '¿2+2?',
            options: ['3', '4', '5', '6'],
            timeLimit: 30,
          },
          timeRemaining: 30,
        });
      });

      expect(mockPlaySoundEffect).toHaveBeenCalledWith('questionStart');
    });

    it('ticks in the last five seconds while the player has not answered', () => {
      renderPlay();

      act(() => {
        mockSocketHandlers['timer-update']?.({ timeRemaining: 5 });
      });

      expect(mockPlaySoundEffect).toHaveBeenCalledWith('tick');
    });

    it('does not tick before the last five seconds', () => {
      renderPlay();

      act(() => {
        mockSocketHandlers['timer-update']?.({ timeRemaining: 6 });
      });

      expect(mockPlaySoundEffect).not.toHaveBeenCalled();
    });

    it('does not tick when the time is up', () => {
      renderPlay();

      act(() => {
        mockSocketHandlers['timer-update']?.({ timeRemaining: 0 });
      });

      expect(mockPlaySoundEffect).not.toHaveBeenCalled();
    });

    it('does not tick for a player who already answered', () => {
      useGameStore.setState({ answerSubmitted: true, myAnswer: AnswerOptionValue.B });
      renderPlay();

      act(() => {
        mockSocketHandlers['timer-update']?.({ timeRemaining: 3 });
      });

      expect(mockPlaySoundEffect).not.toHaveBeenCalled();
    });

    it('plays the closing effect when the game ends', () => {
      renderPlay();

      act(() => {
        mockSocketHandlers['game-ended']?.({
          gameId: 'game-1',
          endedAt: '2026-01-01T00:00:00.000Z',
          finalLeaderboard: FINAL_LEADERBOARD,
          statistics: { totalQuestions: 10, averageScore: 70 },
        });
      });

      expect(mockPlaySoundEffect).toHaveBeenCalledWith('gameEnd');
    });

    it('plays no effect that says whether an answer was right', () => {
      expect(sourceOfScreen()).not.toMatch(
        /playSoundEffect\('(correct|wrong|incorrect)/i
      );
    });
  });

  it('reads every color and type value from the design tokens', () => {
    const source = sourceOfScreen();

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
  });

  it('carries no emoji', () => {
    expect(EMOJI_PATTERN.test(sourceOfScreen())).toBe(false);
  });
});
