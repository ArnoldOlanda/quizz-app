import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HistoryScreen from '../index';
import type { PlayerGameSummary } from '@/types';

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  },
}));

const mockRefetch = jest.fn();
const mockFetchNextPage = jest.fn();
const mockState: {
  data: { pages: { items: PlayerGameSummary[] }[] } | undefined;
  isLoading: boolean;
  isError: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
} = {
  data: undefined,
  isLoading: false,
  isError: false,
  hasNextPage: false,
  isFetchingNextPage: false,
};

jest.mock('@/services/answer.service', () => ({
  useMyGames: () => ({
    ...mockState,
    refetch: mockRefetch,
    fetchNextPage: mockFetchNextPage,
  }),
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

const GAMES: PlayerGameSummary[] = [
  {
    gameId: 'g1',
    quizName: 'Capitales',
    endedAt: '2026-12-01T20:00:00.000Z',
    rank: 1,
    totalPlayers: 3,
    points: 1450,
    correctAnswers: 5,
    totalQuestions: 8,
  },
  {
    gameId: 'g2',
    quizName: 'Historia',
    endedAt: null,
    rank: 2,
    totalPlayers: 2,
    points: 900,
    correctAnswers: 3,
    totalQuestions: 4,
  },
];

function renderHistory() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <HistoryScreen />
    </SafeAreaProvider>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockState.data = { pages: [{ items: GAMES }] };
  mockState.isLoading = false;
  mockState.isError = false;
  mockState.hasNextPage = false;
  mockState.isFetchingNextPage = false;
});

describe('HistoryScreen', () => {
  it('lists every game with its quiz, position, points and hits', () => {
    renderHistory();

    expect(screen.getByText('Historial')).toBeTruthy();
    expect(screen.getByText('Capitales')).toBeTruthy();
    expect(screen.getByText('Puesto 1 de 3')).toBeTruthy();
    expect(screen.getByText('1450 pts')).toBeTruthy();
    expect(screen.getByText('5 de 8 correctas')).toBeTruthy();
    expect(screen.getByText('Historia')).toBeTruthy();
    expect(screen.getByText('Puesto 2 de 2')).toBeTruthy();
  });

  it('opens the results of the game that is pressed', () => {
    renderHistory();

    fireEvent.press(screen.getByRole('button', { name: /Capitales/ }));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(app)/game/history/[gameId]',
      params: { gameId: 'g1' },
    });
  });

  it('says so while the history loads', () => {
    mockState.data = undefined;
    mockState.isLoading = true;

    renderHistory();

    expect(screen.getByText('Cargando tu historial...')).toBeTruthy();
  });

  it('says so when the player has not played yet', () => {
    mockState.data = { pages: [{ items: [] }] };

    renderHistory();

    expect(screen.getByText('Todavía no jugaste ninguna partida.')).toBeTruthy();
  });

  it('offers a retry when the history fails to load', () => {
    mockState.data = undefined;
    mockState.isError = true;

    renderHistory();

    expect(screen.getByText('No pudimos cargar tu historial.')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('loads the next page on demand', () => {
    mockState.hasNextPage = true;

    renderHistory();

    fireEvent.press(screen.getByRole('button', { name: 'Ver más' }));

    expect(mockFetchNextPage).toHaveBeenCalledTimes(1);
  });

  it('shows no "Ver más" when every game is already listed', () => {
    renderHistory();

    expect(screen.queryByRole('button', { name: 'Ver más' })).toBeNull();
  });

  it('enriches each row with icons for position, hits, date and the way in', () => {
    renderHistory();

    expect(screen.getByTestId('history-g1-rank-icon')).toBeTruthy();
    expect(screen.getByTestId('history-g1-hits-icon')).toBeTruthy();
    expect(screen.getByTestId('history-g1-date-icon')).toBeTruthy();
    expect(screen.getByTestId('history-g1-open-icon')).toBeTruthy();
    // g2 has no end date, so it shows no date icon
    expect(screen.queryByTestId('history-g2-date-icon')).toBeNull();
  });

  it('goes back with an arrow icon and no text label', () => {
    renderHistory();

    expect(screen.getByTestId('back-arrow')).toBeTruthy();
    expect(screen.queryByText('Volver')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Volver' }));

    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
