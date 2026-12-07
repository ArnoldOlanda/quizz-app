import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '@/constants/design-system';

import GameDetailScreen from '../[gameId]';
import type { GameResults } from '@/types';

const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: (...args: unknown[]) => mockBack(...args) },
  useLocalSearchParams: () => ({ gameId: 'g1' }),
}));

jest.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector: (s: { user: { id: string } }) => unknown) =>
    selector({ user: { id: 'u1' } }),
}));

const mockRefetch = jest.fn();
const mockGameId = jest.fn();
const mockState: {
  data: GameResults | undefined;
  isLoading: boolean;
  isError: boolean;
} = { data: undefined, isLoading: false, isError: false };

jest.mock('@/services/answer.service', () => ({
  useGameResults: (gameId: string | null) => {
    mockGameId(gameId);
    return { ...mockState, refetch: mockRefetch };
  },
}));

jest.mock('react-native-safe-area-context', () => {
  const safeAreaMock = jest.requireActual<{ default: unknown }>(
    'react-native-safe-area-context/jest/mock'
  );

  return safeAreaMock.default;
});

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, right: 0, bottom: 34, left: 0 },
};

const RESULTS: GameResults = {
  gameId: 'g1',
  quizName: 'Capitales',
  totalQuestions: 2,
  startedAt: '2026-12-01T19:50:00.000Z',
  endedAt: '2026-12-01T20:00:00.000Z',
  players: [
    {
      playerId: 'u2',
      playerName: 'Grace',
      totalAnswers: 2,
      correctAnswers: 2,
      incorrectAnswers: 0,
      totalPoints: 2800,
      accuracy: 100,
      averageResponseTime: 1000,
      rank: 1,
      answers: [],
    },
    {
      playerId: 'u1',
      playerName: 'Ada',
      totalAnswers: 2,
      correctAnswers: 1,
      incorrectAnswers: 1,
      totalPoints: 1450,
      accuracy: 50,
      averageResponseTime: 2000,
      rank: 2,
      answers: [
        {
          questionId: 'q1',
          questionText: '¿Capital de Francia?',
          playerAnswer: 'A',
          correctAnswer: 'A',
          isCorrect: true,
          responseTime: 1500,
          pointsEarned: 1450,
        },
        {
          questionId: 'q2',
          questionText: '¿Capital de Italia?',
          playerAnswer: 'B',
          correctAnswer: 'C',
          isCorrect: false,
          responseTime: 2500,
          pointsEarned: 0,
        },
      ],
    },
  ],
};

function renderDetail() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <GameDetailScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockState.data = RESULTS;
  mockState.isLoading = false;
  mockState.isError = false;
});

describe('GameDetailScreen', () => {
  it('asks for the results of the game in the route', () => {
    renderDetail();

    expect(mockGameId).toHaveBeenCalledWith('g1');
  });

  it('titles the screen with the quiz', () => {
    renderDetail();

    expect(screen.getByText('Capitales')).toBeTruthy();
  });

  it('shows the ranking and marks the player', () => {
    renderDetail();

    expect(screen.getByText('Ranking')).toBeTruthy();
    expect(screen.getByText('Grace')).toBeTruthy();
    expect(screen.getByText('Ada (tú)')).toBeTruthy();
    expect(screen.getByText('2800')).toBeTruthy();
    expect(screen.getByText('1450')).toBeTruthy();
  });

  it('marks a correct answer with a written verdict and a check', () => {
    renderDetail();

    expect(screen.getByText('Tus respuestas')).toBeTruthy();
    expect(screen.getByText('¿Capital de Francia?')).toBeTruthy();
    expect(screen.getByText('Correcta')).toBeTruthy();
    expect(screen.getByTestId('answer-verdict-q1-check')).toBeTruthy();
  });

  it('marks a wrong answer and shows the correct one, without echoing the pick', () => {
    renderDetail();

    expect(screen.getByText('¿Capital de Italia?')).toBeTruthy();
    expect(screen.getByText('Incorrecta')).toBeTruthy();
    expect(screen.getByText('Respuesta correcta: C')).toBeTruthy();
    expect(screen.queryByText(/respondiste/i)).toBeNull();
  });

  it('colors the verdicts with the success and danger tones', () => {
    renderDetail();

    const ok = StyleSheet.flatten(screen.getByTestId('answer-verdict-q1').props.style);
    const ko = StyleSheet.flatten(screen.getByTestId('answer-verdict-q2').props.style);

    expect(ok.backgroundColor).toBe(colors.successSurface);
    expect(ko.backgroundColor).toBe(colors.dangerSurface);
  });

  it('says so while the results load', () => {
    mockState.data = undefined;
    mockState.isLoading = true;

    renderDetail();

    expect(screen.getByText('Cargando la partida...')).toBeTruthy();
  });

  it('offers a retry when the results fail to load', () => {
    mockState.data = undefined;
    mockState.isError = true;

    renderDetail();

    expect(screen.getByText('No pudimos cargar la partida.')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('goes back with an arrow icon and no text label', () => {
    renderDetail();

    expect(screen.getByTestId('back-arrow')).toBeTruthy();
    expect(screen.queryByText('Volver')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Volver' }));

    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});

