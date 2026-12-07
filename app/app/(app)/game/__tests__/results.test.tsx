import fs from 'fs';
import path from 'path';

import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import {
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/lib';

import ResultsScreen from '../results';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import { RoomStatus } from '@/types';
import { colors, fontFamilies, fontSizes } from '@/constants/design-system';

jest.mock('@/lib', () => ({
  api: {
    get: jest.fn(),
  },
}));

const mockedApi = jest.mocked(api);

const mockCalls: string[] = [];
const mockRouterReplace = jest.fn((...args: unknown[]) => {
  mockCalls.push('replace');
  return args;
});

jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockRouterReplace(...args),
  },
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

const LEADERBOARD = [
  {
    playerId: 'user-2',
    playerName: 'Beto',
    points: 30,
    correctAnswers: 3,
    rank: 1,
    medal: 'gold' as const,
  },
  {
    playerId: 'user-1',
    playerName: 'Ana',
    points: 20,
    correctAnswers: 2,
    rank: 2,
    medal: 'silver' as const,
  },
  {
    playerId: 'user-3',
    playerName: 'Caro',
    points: 10,
    correctAnswers: 1,
    rank: 3,
    medal: null,
  },
];

function renderResults() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });

  return render(
    <QueryClientProvider client={client}>
      <SafeAreaProvider initialMetrics={METRICS}>
        <ResultsScreen />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

const GAME_QUESTIONS = [
  {
    id: 'q1',
    question: '¿Capital de Francia?',
    optionA: 'París',
    optionB: 'Lyon',
    optionC: 'Marsella',
    optionD: 'Niza',
    answer: '',
  },
  {
    id: 'q2',
    question: '¿Capital de Italia?',
    optionA: 'Milán',
    optionB: 'Roma',
    optionC: 'Turín',
    optionD: 'Nápoles',
    answer: '',
  },
  {
    id: 'q3',
    question: '¿Capital de España?',
    optionA: 'Madrid',
    optionB: 'Sevilla',
    optionC: 'Bilbao',
    optionD: 'Vigo',
    answer: '',
  },
];

function resultsResponse(
  players: { playerId: string; answers: unknown[] }[] = [
    {
      playerId: 'user-2',
      answers: [
        {
          questionId: 'q1',
          questionText: '¿Capital de Francia?',
          playerAnswer: 'B',
          correctAnswer: 'A',
          isCorrect: false,
          responseTime: 4,
          pointsEarned: 0,
        },
      ],
    },
    {
      playerId: 'user-1',
      answers: [
        {
          questionId: 'q2',
          questionText: '¿Capital de Italia?',
          playerAnswer: 'A',
          correctAnswer: 'B',
          isCorrect: false,
          responseTime: 6,
          pointsEarned: 0,
        },
        {
          questionId: 'q1',
          questionText: '¿Capital de Francia?',
          playerAnswer: 'A',
          correctAnswer: 'A',
          isCorrect: true,
          responseTime: 3,
          pointsEarned: 1450,
        },
      ],
    },
  ]
) {
  return { data: { data: { gameId: 'game-1', players } } } as never;
}

async function expandReview() {
  fireEvent.press(screen.getByRole('button', { name: 'Ver mis respuestas' }));
  await screen.findByTestId('results-review-list');
}

function styleOf(element: ReactTestInstance): ViewStyle & TextStyle {
  return StyleSheet.flatten(
    element.props.style as StyleProp<ViewStyle & TextStyle>
  ) as ViewStyle & TextStyle;
}

function sourceOfScreen(): string {
  return fs.readFileSync(path.join(__dirname, '..', 'results.tsx'), 'utf8');
}

describe('ResultsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCalls.length = 0;

    useAuthStore.setState({ user: USER });
    useRoomStore.setState({
      room: {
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
      },
      gameId: 'game-1',
    });
    useGameStore.setState({
      phase: 'ended',
      gameId: 'game-1',
      leaderboard: LEADERBOARD,
      finalStats: { totalQuestions: 10, averageScore: 70 },
      gameQuestions: GAME_QUESTIONS,
    });
    mockedApi.get.mockResolvedValue(resultsResponse());
  });

  it('announces the winner in writing and gives the name the display scale', () => {
    renderResults();

    const winner = screen.getByTestId('results-winner');
    expect(within(winner).getByText('Ganó la ronda')).toBeTruthy();
    expect(within(winner).getByText('Beto')).toBeTruthy();
    expect(within(winner).getByText('30 pts')).toBeTruthy();

    const name = styleOf(screen.getByTestId('results-winner-name'));
    expect(name.fontSize).toBe(fontSizes.display);
    expect(name.fontFamily).toBe(fontFamilies.semibold);
  });

  it('shows the player own position, points and correct answers', () => {
    renderResults();

    const mine = screen.getByTestId('results-my-result');
    expect(within(mine).getByText('Tu resultado')).toBeTruthy();
    expect(within(mine).getByText('#2')).toBeTruthy();
    expect(within(mine).getByText('Posición')).toBeTruthy();
    expect(within(mine).getByText('20')).toBeTruthy();
    expect(within(mine).getByText('Puntos')).toBeTruthy();
    expect(within(mine).getByText('2')).toBeTruthy();
    expect(within(mine).getByText('Correctas')).toBeTruthy();
  });

  it('shows the final ranking with written positions and marks the player own row', () => {
    renderResults();

    expect(screen.getAllByTestId(/^results-row-/)).toHaveLength(3);

    const first = screen.getByTestId('results-row-user-2');
    expect(within(first).getByText('#1')).toBeTruthy();
    expect(within(first).getByText('3 correctas')).toBeTruthy();
    expect(within(first).getByText('30')).toBeTruthy();

    const own = screen.getByTestId('results-row-user-1');
    expect(within(own).getByText('Ana (vos)')).toBeTruthy();
    expect(within(own).getByText('#2')).toBeTruthy();

    expect(styleOf(own).backgroundColor).toBe(colors.accentSurface);
    expect(styleOf(first).backgroundColor).not.toBe(colors.accentSurface);
    expect(styleOf(first).backgroundColor).not.toBe(colors.warningSurface);
  });

  it('shows the final statistics when the round reported them', () => {
    renderResults();

    const stats = screen.getByTestId('results-stats');
    expect(within(stats).getByText('Estadísticas')).toBeTruthy();
    expect(within(stats).getByText('10')).toBeTruthy();
    expect(within(stats).getByText('Preguntas')).toBeTruthy();
    expect(within(stats).getByText('70')).toBeTruthy();
    expect(within(stats).getByText('Promedio')).toBeTruthy();
  });

  it('hides the final statistics when the round reported none', () => {
    useGameStore.setState({ finalStats: null });

    renderResults();

    expect(screen.queryByTestId('results-stats')).toBeNull();
    expect(screen.queryByText('Estadísticas')).toBeNull();
  });

  it('clears the room, resets the game and returns home from the footer action', () => {
    const realClearRoom = useRoomStore.getState().clearRoom;
    const realReset = useGameStore.getState().reset;

    useRoomStore.setState({
      clearRoom: () => {
        mockCalls.push('clearRoom');
      },
    });
    useGameStore.setState({
      reset: () => {
        mockCalls.push('reset');
      },
    });

    renderResults();

    fireEvent.press(screen.getByRole('button', { name: 'Volver al inicio' }));

    expect(mockCalls).toEqual(['clearRoom', 'reset', 'replace']);
    expect(mockRouterReplace).toHaveBeenCalledWith('/(app)');

    act(() => {
      useRoomStore.setState({ clearRoom: realClearRoom });
      useGameStore.setState({ reset: realReset });
    });
  });

  describe('answer review', () => {
    it('is collapsed by default and does not fetch anything yet', () => {
      renderResults();

      const toggle = screen.getByRole('button', { name: 'Ver mis respuestas' });
      expect(toggle.props.accessibilityState).toMatchObject({ expanded: false });
      expect(screen.queryByTestId('results-review-list')).toBeNull();
      expect(screen.queryByText('Tu respuesta', { exact: false })).toBeNull();
      expect(mockedApi.get).not.toHaveBeenCalled();
    });

    it('expands on press, announces it and fetches the game results', async () => {
      renderResults();

      await expandReview();

      const toggle = screen.getByRole('button', { name: 'Ver mis respuestas' });
      expect(toggle.props.accessibilityState).toMatchObject({ expanded: true });
      expect(mockedApi.get).toHaveBeenCalledWith('/answers/game/game-1/results');
    });

    it('collapses again on a second press', async () => {
      renderResults();
      await expandReview();

      fireEvent.press(screen.getByRole('button', { name: 'Ver mis respuestas' }));

      expect(screen.queryByTestId('results-review-list')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Ver mis respuestas' }).props
          .accessibilityState
      ).toMatchObject({ expanded: false });
    });

    it('lists every question in game order with the written mark of the player own answers', async () => {
      renderResults();
      await expandReview();

      const first = screen.getByTestId('results-review-0');
      expect(within(first).getByText('¿Capital de Francia?')).toBeTruthy();
      expect(within(first).getByText('Correcta')).toBeTruthy();
      expect(within(first).getByText('Tu respuesta: A — París')).toBeTruthy();
      expect(within(first).getByText('Correcta: A — París')).toBeTruthy();
      expect(within(first).getByText('1450 pts')).toBeTruthy();

      const second = screen.getByTestId('results-review-1');
      expect(within(second).getByText('¿Capital de Italia?')).toBeTruthy();
      expect(within(second).getByText('Incorrecta')).toBeTruthy();
      expect(within(second).getByText('Tu respuesta: A — Milán')).toBeTruthy();
      expect(within(second).getByText('Correcta: B — Roma')).toBeTruthy();

      expect(screen.getAllByTestId(/^results-review-\d+$/)).toHaveLength(3);
    });

    it('lists a question the player did not answer as Sin respuesta', async () => {
      renderResults();
      await expandReview();

      const third = screen.getByTestId('results-review-2');
      expect(within(third).getByText('¿Capital de España?')).toBeTruthy();
      expect(within(third).getByText('Sin respuesta')).toBeTruthy();
      expect(within(third).queryByText('Correcta')).toBeNull();
      expect(within(third).queryByText('Incorrecta')).toBeNull();
      expect(within(third).queryByText(/^Tu respuesta/)).toBeNull();
    });

    it('lists every question as Sin respuesta when the player has no answers saved', async () => {
      mockedApi.get.mockResolvedValue(
        resultsResponse([{ playerId: 'user-2', answers: [] }])
      );

      renderResults();
      await expandReview();

      expect(screen.getAllByText('Sin respuesta')).toHaveLength(3);
    });

    it('writes a loading state while the answers load', async () => {
      mockedApi.get.mockReturnValue(new Promise(() => undefined) as never);

      renderResults();
      fireEvent.press(screen.getByRole('button', { name: 'Ver mis respuestas' }));

      expect(await screen.findByText('Cargando tus respuestas...')).toBeTruthy();
    });

    it('writes an error state and retries from its action', async () => {
      mockedApi.get.mockRejectedValueOnce(new Error('network'));

      renderResults();
      fireEvent.press(screen.getByRole('button', { name: 'Ver mis respuestas' }));

      expect(
        await screen.findByText('No pudimos cargar tus respuestas.')
      ).toBeTruthy();

      fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));

      expect(await screen.findByTestId('results-review-list')).toBeTruthy();
      expect(mockedApi.get).toHaveBeenCalledTimes(2);
    });

    it('colors the marks with status tones and always writes them', async () => {
      renderResults();
      await expandReview();

      const ok = within(screen.getByTestId('results-review-0')).getByText('Correcta');
      const bad = within(screen.getByTestId('results-review-1')).getByText('Incorrecta');

      expect(styleOf(ok).color).toBe(colors.success);
      expect(styleOf(bad).color).toBe(colors.danger);
    });
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderResults();

    expect(styleOf(screen.getByTestId('results-header')).paddingTop).toBe(
      INSETS.top
    );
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
