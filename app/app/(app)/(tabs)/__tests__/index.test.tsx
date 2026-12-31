import fs from 'fs';
import path from 'path';

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactTestInstance } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from '../index';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { usePendingJoinStore } from '@/stores/pending-join.store';
import { useToastStore } from '@/stores/toast.store';

const mockFindByCode = jest.fn();
const mockCreateRoom = jest.fn();
const mockEmit = jest.fn();
const mockRouterPush = jest.fn();
const mockRouterReplace = jest.fn();

jest.mock('@/services/room.service', () => ({
  roomService: {
    findByCode: (...args: unknown[]) => mockFindByCode(...args),
    create: (...args: unknown[]) => mockCreateRoom(...args),
  },
}));

jest.mock('@/hooks/use-socket', () => ({
  useSocket: () => ({ emit: mockEmit }),
}));

jest.mock('@/hooks/use-quiz', () => ({
  useQuizzes: () => ({
    data: [
      { id: 'quiz-1', name: 'Trivia', difficulty: 'medium', questions: [] },
    ],
  }),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: mockRouterReplace,
  }),
}));

jest.mock('@/components/ui/quiz-picker-modal', () => ({
  QuizPickerModal: mockQuizPickerStub,
}));

jest.mock('react-native-safe-area-context', () => {
  const safeAreaMock = jest.requireActual<{ default: unknown }>(
    'react-native-safe-area-context/jest/mock'
  );

  return safeAreaMock.default;
});

/**
 * Stub of the shared quiz picker. It stands in for the bottom sheet so the
 * screen test can observe that the picker opens and that a picked quiz
 * reaches the screen handler.
 */
function mockQuizPickerStub({
  visible,
  onSelect,
}: {
  visible: boolean;
  onSelect: (quizId: string) => void;
}) {
  if (!visible) {
    return null;
  }

  return (
    <Pressable
      testID="quiz-picker-modal"
      accessibilityRole="button"
      accessibilityLabel="Elige un quiz"
      onPress={() => onSelect('quiz-1')}
    >
      <Text>Elige un quiz</Text>
    </Pressable>
  );
}

const INSETS = { top: 47, right: 0, bottom: 34, left: 0 };

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: INSETS,
};

const USER = {
  id: 'user-1',
  name: 'Ada',
  email: 'ada@example.com',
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
  status: 'waiting',
  host: { id: 'user-1', name: 'Ada', email: 'ada@example.com' },
  players: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function renderHome() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <QueryClientProvider client={queryClient}>
        <HomeScreen />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function styleOf(element: ReactTestInstance): ViewStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>) as ViewStyle;
}

function codeInput() {
  return screen.getByLabelText('Código de sala');
}

const toasts = () => useToastStore.getState().toasts;

beforeEach(() => {
  useToastStore.setState({ toasts: [] });
});

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockEmit.mockResolvedValue(undefined);
    mockFindByCode.mockResolvedValue(ROOM);
    mockCreateRoom.mockResolvedValue({ ...ROOM, games: [{ id: 'game-1' }] });

    useAuthStore.setState({ user: USER });
    useRoomStore.setState({
      room: null,
      quiz: null,
      selectedQuiz: null,
      gameId: null,
      isHost: false,
    });
  });

  it('shows the compact header with the screen title and the user name', () => {
    renderHome();

    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByRole('header')).toHaveTextContent('Home');
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderHome();

    expect(styleOf(screen.getByTestId('home-header')).paddingTop).toBe(INSETS.top);
  });

  it('drops the invented statistics row', () => {
    renderHome();

    expect(screen.queryByText('partidas')).toBeNull();
    expect(screen.queryByText('racha')).toBeNull();
    expect(screen.queryByText('XP')).toBeNull();
  });

  it('keeps the four entry points of the screen', () => {
    renderHome();

    expect(screen.getByRole('button', { name: 'Unirse' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Crear sala' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Practicar solo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mis quizzes' })).toBeTruthy();
  });

  it('keeps the join action disabled while the code is empty', () => {
    renderHome();

    expect(screen.getByRole('button', { name: 'Unirse' })).toBeDisabled();
  });

  it('enables the join action as soon as the player typed something', () => {
    renderHome();

    fireEvent.changeText(codeInput(), 'A');

    expect(screen.getByRole('button', { name: 'Unirse' })).toBeEnabled();
  });

  it('does not report the eight character rule before the player tries to join', () => {
    renderHome();

    fireEvent.changeText(codeInput(), 'ABC');

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('El código debe tener 8 caracteres')).toBeNull();
    expect(screen.getByText('3/8')).toBeTruthy();
  });

  it('reports the eight character rule inline and never calls the room service for a short code', async () => {
    renderHome();

    fireEvent.changeText(codeInput(), 'ABC');

    fireEvent.press(screen.getByRole('button', { name: 'Unirse' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'El código debe tener 8 caracteres'
      );
    });

    expect(screen.getByText('El código debe tener 8 caracteres')).toBeTruthy();
    expect(mockFindByCode).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it('clears the inline error when the player types again', async () => {
    renderHome();

    fireEvent.changeText(codeInput(), 'ABC');
    fireEvent.press(screen.getByRole('button', { name: 'Unirse' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
    });

    fireEvent.changeText(codeInput(), 'ABCD');

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText('El código debe tener 8 caracteres')).toBeNull();
    expect(screen.getByText('4/8')).toBeTruthy();
  });

  it('keeps the code uppercase and never longer than eight characters', () => {
    renderHome();

    fireEvent.changeText(codeInput(), 'abcdefghij');

    expect(codeInput().props.value).toBe('ABCDEFGH');
  });

  it('joins the room with an eight character code and goes to the lobby', async () => {
    renderHome();

    fireEvent.changeText(codeInput(), 'abcd1234');
    fireEvent.press(screen.getByRole('button', { name: 'Unirse' }));

    await waitFor(() => {
      expect(mockFindByCode).toHaveBeenCalledWith('ABCD1234');
    });

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith('/(app)/room/lobby');
    });

    expect(mockEmit).toHaveBeenCalledWith('join-room', {
      roomId: 'room-1',
    });
  });

  it('prefills the code that came in through a join link and consumes it', () => {
    usePendingJoinStore.setState({ code: 'ZXCV5678' });

    renderHome();

    expect(codeInput().props.value).toBe('ZXCV5678');
    expect(usePendingJoinStore.getState().code).toBeNull();
  });

  it('joins the room by itself from a pending code and goes to the lobby', async () => {
    usePendingJoinStore.setState({ code: 'QWER7890' });

    renderHome();

    await waitFor(() => {
      expect(mockFindByCode).toHaveBeenCalledWith('QWER7890');
    });
    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith('/(app)/room/lobby');
    });
    expect(mockEmit).toHaveBeenCalledWith('join-room', { roomId: 'room-1' });
    expect(useRoomStore.getState().room?.id).toBe('room-1');
    expect(useRoomStore.getState().isHost).toBe(false);
  });

  it('joins a link that arrives while the screen is already open', async () => {
    renderHome();

    act(() => {
      usePendingJoinStore.getState().setCode('ZXCV5678');
    });

    await waitFor(() => {
      expect(mockFindByCode).toHaveBeenCalledWith('ZXCV5678');
    });
    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith('/(app)/room/lobby');
    });
  });

  it('leaves the lobby it is in before joining the room of the link', async () => {
    useRoomStore.setState({ room: { ...ROOM, id: 'old-room', roomCode: 'OLDROOM1' } as never });
    usePendingJoinStore.setState({ code: 'QWER7890' });

    renderHome();

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith('/(app)/room/lobby');
    });
    expect(mockEmit.mock.calls.map(([event]) => event)).toEqual(['leave-room', 'join-room']);
    expect(mockEmit).toHaveBeenNthCalledWith(1, 'leave-room', { roomId: 'old-room' });
    expect(mockEmit).toHaveBeenNthCalledWith(2, 'join-room', { roomId: 'room-1' });
  });

  it('goes back to the lobby without joining again when the link is the room it is in', async () => {
    useRoomStore.setState({ room: ROOM as never });
    usePendingJoinStore.setState({ code: 'ABCD1234' });

    renderHome();

    await waitFor(() => {
      expect(mockRouterReplace).toHaveBeenCalledWith('/(app)/room/lobby');
    });
    expect(mockEmit).not.toHaveBeenCalled();
  });

  it('reports a link to a room that cannot be joined and keeps the code to retry', async () => {
    mockFindByCode.mockRejectedValue(new Error('Sala no encontrada'));
    usePendingJoinStore.setState({ code: 'QWER7890' });

    renderHome();

    await waitFor(() => {
      expect(toasts()).toContainEqual(
        expect.objectContaining({ title: 'Error', message: 'Sala no encontrada' })
      );
    });
    expect(mockRouterReplace).not.toHaveBeenCalled();
    expect(codeInput().props.value).toBe('QWER7890');
  });

  it('keeps the alert behavior when the room service fails', async () => {
    mockFindByCode.mockRejectedValue(new Error('Sala no encontrada'));

    renderHome();

    fireEvent.changeText(codeInput(), 'ABCD1234');
    fireEvent.press(screen.getByRole('button', { name: 'Unirse' }));

    await waitFor(() => {
      expect(toasts()).toContainEqual(
        expect.objectContaining({ title: 'Error', message: 'Sala no encontrada' })
      );
    });

    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it('opens the quiz picker when creating a room', () => {
    renderHome();

    expect(screen.queryByTestId('quiz-picker-modal')).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Crear sala' }));

    expect(screen.getByTestId('quiz-picker-modal')).toBeTruthy();
  });

  it('starts a solo practice from the quiz picker', () => {
    renderHome();

    fireEvent.press(screen.getByRole('button', { name: 'Practicar solo' }));

    fireEvent.press(screen.getByTestId('quiz-picker-modal'));

    expect(mockRouterPush).toHaveBeenCalledWith('/(app)/game/practice/quiz-1');
  });

  it('opens the quizzes library', () => {
    renderHome();

    fireEvent.press(screen.getByRole('button', { name: 'Mis quizzes' }));

    expect(mockRouterPush).toHaveBeenCalledWith('/(app)/(tabs)/quizzes');
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'index.tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
  });
});
