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
}));

jest.mock('@react-navigation/native', () => ({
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

const LEADERBOARD = [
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
      isCorrect: null,
      correctAnswer: null,
      leaderboard: [],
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
      playerId: 'user-1',
      selectedOption: AnswerOptionValue.B,
      timeElapsed: expect.any(Number),
    });
    expect(Number.isInteger(payload.timeElapsed)).toBe(true);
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

  it('confirms the submitted answer while the round waits for the outcome', () => {
    useGameStore.setState({ answerSubmitted: true, myAnswer: AnswerOptionValue.A });

    renderPlay();

    const notice = screen.getByTestId('answer-submitted');
    expect(within(notice).getByText('Respuesta enviada')).toBeTruthy();
    expect(
      within(notice).getByText(
        'Esperando a que termine el tiempo para mostrar el resultado.'
      )
    ).toBeTruthy();
  });

  it('writes the correct outcome and marks the correct option', () => {
    useGameStore.setState({
      phase: 'answer-feedback',
      answerSubmitted: true,
      myAnswer: AnswerOptionValue.A,
      isCorrect: true,
      correctAnswer: AnswerOptionValue.A,
    });

    renderPlay();

    expect(screen.getByText('Correcto')).toBeTruthy();
    expect(screen.getByText('Correcta')).toBeTruthy();
  });

  it('writes the wrong outcome and marks the wrong option', () => {
    useGameStore.setState({
      phase: 'answer-feedback',
      answerSubmitted: true,
      myAnswer: AnswerOptionValue.B,
      isCorrect: false,
      correctAnswer: AnswerOptionValue.A,
    });

    renderPlay();

    expect(screen.getByText('Incorrecto')).toBeTruthy();
    expect(screen.getByText('Incorrecta')).toBeTruthy();
    expect(screen.getByText('La respuesta correcta era: A')).toBeTruthy();
  });

  it('writes the timeout outcome when the player did not answer', () => {
    useGameStore.setState({
      phase: 'answer-feedback',
      answerSubmitted: false,
      myAnswer: null,
      isCorrect: false,
      correctAnswer: AnswerOptionValue.A,
    });

    renderPlay();

    expect(screen.getByText('Se acabó el tiempo')).toBeTruthy();
    expect(screen.getByText('La respuesta correcta era: A')).toBeTruthy();
  });

  it('shows the leaderboard with written positions and no medals', () => {
    useGameStore.setState({ phase: 'leaderboard', leaderboard: LEADERBOARD });

    renderPlay();

    expect(screen.getByText('#1')).toBeTruthy();
    expect(screen.getByText('#2')).toBeTruthy();
    expect(screen.getByText('Ana (vos)')).toBeTruthy();
    expect(screen.getByText('3 correctas · 40 pts')).toBeTruthy();
    expect(screen.getByText('40')).toBeTruthy();
  });

  it('marks the player own row with the accent zone', () => {
    useGameStore.setState({ phase: 'leaderboard', leaderboard: LEADERBOARD });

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
        finalLeaderboard: LEADERBOARD,
        statistics: { totalQuestions: 10, averageScore: 70 },
      });
    });

    expect(mockRouterPush).toHaveBeenCalledWith('/(app)/game/results');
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
