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
  Share,
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import LobbyScreen from '../lobby';
import { useAuthStore } from '@/stores/auth.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import { Difficulty, RoomStatus } from '@/types';
import { colors, fontSizes, letterSpacings } from '@/constants/design-system';
import { useConfirmStore } from '@/stores/confirm.store';
import { useToastStore } from '@/stores/toast.store';

const mockEmit = jest.fn();
const mockRouterPush = jest.fn();
const mockRouterReplace = jest.fn();
const mockSocketHandlers: Record<string, (data: unknown) => void> = {};
const mockSetStringAsync = jest.fn();
const mockUseBackgroundMusic = jest.fn();

jest.mock('@/hooks/use-audio', () => ({
  useBackgroundMusic: (...args: unknown[]) => mockUseBackgroundMusic(...args),
}));

jest.mock('expo-clipboard', () => ({
  setStringAsync: (...args: unknown[]) => mockSetStringAsync(...args),
}));

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  NotificationFeedbackType: { Success: 'success' },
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
  useRouter: () => ({
    push: (...args: unknown[]) => mockRouterPush(...args),
    replace: (...args: unknown[]) => mockRouterReplace(...args),
  }),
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

const SELECTED_QUIZ = {
  id: 'quiz-1',
  name: 'Trivia de cine',
  difficulty: Difficulty.EASY,
  totalQuestions: 10,
};

function renderLobby() {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LobbyScreen />
    </SafeAreaProvider>
  );
}

function styleOf(element: ReactTestInstance): ViewStyle & TextStyle {
  return StyleSheet.flatten(
    element.props.style as StyleProp<ViewStyle & TextStyle>
  ) as ViewStyle & TextStyle;
}

const toasts = () => useToastStore.getState().toasts;

beforeEach(() => {
  useToastStore.setState({ toasts: [] });
  useConfirmStore.setState({ request: null });
});

describe('LobbyScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    for (const key of Object.keys(mockSocketHandlers)) {
      delete mockSocketHandlers[key];
    }

    mockEmit.mockResolvedValue(undefined);
    mockSetStringAsync.mockResolvedValue(true);

    useAuthStore.setState({ user: USER });
    useRoomStore.setState({
      room: ROOM,
      quiz: null,
      selectedQuiz: SELECTED_QUIZ,
      gameId: 'game-1',
      isHost: true,
    });
    useGameStore.setState({ gameId: null, totalQuestions: 0 });
  });

  describe('room code actions', () => {
    it('copies the room code and confirms it on the button', async () => {
      renderLobby();

      await act(async () => {
        fireEvent.press(screen.getByTestId('copy-room-code'));
      });

      expect(mockSetStringAsync).toHaveBeenCalledWith('ABCD1234');
      expect(screen.getByText('¡Copiado!')).toBeTruthy();
    });

    it('alerts when the clipboard write fails', async () => {
      mockSetStringAsync.mockRejectedValueOnce(new Error('nope'));
      renderLobby();

      await act(async () => {
        fireEvent.press(screen.getByTestId('copy-room-code'));
      });

      expect(toasts()).toContainEqual(
        expect.objectContaining({ title: 'No se pudo copiar', message: expect.any(String) })
      );
      expect(screen.queryByText('¡Copiado!')).toBeNull();
    });

    it('opens the system share sheet with the room code', async () => {
      const shareSpy = jest
        .spyOn(Share, 'share')
        .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
      renderLobby();

      await act(async () => {
        fireEvent.press(screen.getByTestId('share-room-code'));
      });

      expect(shareSpy).toHaveBeenCalledWith({
        message: expect.stringContaining('ABCD1234'),
      });
      shareSpy.mockRestore();
    });
  });

  it('plays the lobby music while the room waits', () => {
    renderLobby();

    expect(mockUseBackgroundMusic).toHaveBeenCalledWith('lobby');
  });

  it('shows the compact header with the screen title and the selected quiz name', () => {
    renderLobby();

    expect(screen.getByText('Sala')).toBeTruthy();
    expect(
      within(screen.getByTestId('lobby-header')).getByText('Trivia de cine')
    ).toBeTruthy();
    expect(screen.getByRole('header')).toHaveTextContent('Sala');
  });

  it('reserves the top safe area inset instead of hardcoding a top padding', () => {
    renderLobby();

    expect(styleOf(screen.getByTestId('lobby-header')).paddingTop).toBe(INSETS.top);
  });

  it('shows the room code as the dominant readout', () => {
    renderLobby();

    expect(screen.getByText('Código de sala')).toBeTruthy();
    expect(screen.getByText('ABCD1234')).toBeTruthy();
  });

  it('reads the room code zone, size and tracking from the design tokens', () => {
    renderLobby();

    expect(styleOf(screen.getByTestId('room-code')).backgroundColor).toBe(
      colors.accentSurface
    );

    const code = styleOf(screen.getByText('ABCD1234'));
    expect(code.fontSize).toBe(fontSizes.display);
    expect(code.letterSpacing).toBe(letterSpacings.code);
    expect(code.color).toBe(colors.text);
  });

  it('renders one row per player and marks the host row with the Host tag', () => {
    renderLobby();

    expect(screen.getAllByTestId(/^player-row-/)).toHaveLength(2);
    expect(screen.getByText('Ana (tú)')).toBeTruthy();
    expect(screen.getByText('Beto')).toBeTruthy();

    const hostRow = screen.getByTestId('player-row-user-1');
    expect(within(hostRow).getByText('Host')).toBeTruthy();

    const guestRow = screen.getByTestId('player-row-user-2');
    expect(within(guestRow).queryByText('Host')).toBeNull();
  });

  it('shows the selected quiz with its difficulty and the question count', () => {
    renderLobby();

    const quiz = screen.getByTestId('selected-quiz');
    expect(within(quiz).getByText('Trivia de cine')).toBeTruthy();
    expect(within(quiz).getByText('Fácil')).toBeTruthy();
    expect(within(quiz).getByText('10 preguntas')).toBeTruthy();
  });

  it('shows the waiting state when no quiz is selected yet', () => {
    useRoomStore.setState({ selectedQuiz: null });

    renderLobby();

    expect(screen.getByText('Todavía no seleccionaste un quiz.')).toBeTruthy();
    expect(screen.queryByText('Trivia de cine')).toBeNull();
  });

  it('tells a guest that the host still has to pick a quiz', () => {
    useRoomStore.setState({ selectedQuiz: null, isHost: false });

    renderLobby();

    expect(screen.getByText('Esperando a que el host seleccione un quiz.')).toBeTruthy();
  });

  it('emits the start event and opens the live round when the host starts the game', async () => {
    renderLobby();

    const startButton = screen.getByRole('button', { name: 'Iniciar partida' });
    expect(startButton).toBeEnabled();

    fireEvent.press(startButton);

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockEmit).toHaveBeenCalledWith('start-game', 'game-1');

    act(() => {
      mockSocketHandlers['game-started']?.({
        gameId: 'game-1',
        totalQuestions: 10,
      });
    });

    expect(mockRouterPush).toHaveBeenCalledWith('/(app)/game/play');
  });

  it('keeps the start action disabled until a game and a second player are there', () => {
    useRoomStore.setState({
      gameId: null,
      room: { ...ROOM, players: [ROOM.players[0]] },
    });

    renderLobby();

    expect(screen.getByRole('button', { name: 'Iniciar partida' })).toBeDisabled();
  });

  it('offers the host the close and start actions', () => {
    renderLobby();

    expect(screen.getByRole('button', { name: 'Cerrar sala' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Iniciar partida' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Salir' })).toBeNull();
  });

  it('asks the host to confirm before closing the room', async () => {
    renderLobby();

    fireEvent.press(screen.getByRole('button', { name: 'Cerrar sala' }));

    expect(useConfirmStore.getState().request).toMatchObject({
      title: 'Cerrar sala',
      confirmLabel: 'Cerrar',
      destructive: true,
    });
    expect(mockEmit).not.toHaveBeenCalled();

    await act(async () => {
      useConfirmStore.getState().resolve(true);
    });

    expect(mockEmit).toHaveBeenCalledWith('close-room', { roomCode: 'ABCD1234' });
    expect(mockRouterReplace).toHaveBeenCalledWith('/(app)');
  });

  it('keeps the room open when the host cancels the confirmation', async () => {
    renderLobby();

    fireEvent.press(screen.getByRole('button', { name: 'Cerrar sala' }));
    await act(async () => {
      useConfirmStore.getState().resolve(false);
    });

    expect(mockEmit).not.toHaveBeenCalled();
    expect(mockRouterReplace).not.toHaveBeenCalled();
  });

  it('reports a failed close as a toast', async () => {
    mockEmit.mockRejectedValueOnce(new Error('No se pudo cerrar'));
    renderLobby();

    fireEvent.press(screen.getByRole('button', { name: 'Cerrar sala' }));
    await act(async () => {
      useConfirmStore.getState().resolve(true);
    });

    expect(toasts()).toContainEqual(
      expect.objectContaining({ tone: 'danger', message: 'No se pudo cerrar' })
    );
  });

  it('does not offer the host-only actions to a guest', () => {
    useRoomStore.setState({ isHost: false });

    renderLobby();

    expect(screen.queryByRole('button', { name: 'Iniciar partida' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cerrar sala' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Salir' })).toBeTruthy();
  });

  it('leaves the room when the guest uses the leave action', async () => {
    useRoomStore.setState({ isHost: false });

    renderLobby();

    fireEvent.press(screen.getByRole('button', { name: 'Salir' }));

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockEmit).toHaveBeenCalledWith('leave-room', {
      roomId: 'room-1',
    });
    expect(mockRouterReplace).toHaveBeenCalledWith('/(app)');
  });

  it('keeps the player-joined subscription and renders the new player', () => {
    renderLobby();

    expect(screen.queryByText('Caro')).toBeNull();

    act(() => {
      mockSocketHandlers['player-joined']?.({
        players: [
          { id: 'user-1', name: 'Ana' },
          { id: 'user-2', name: 'Beto' },
          { id: 'user-3', name: 'Caro' },
        ],
      });
    });

    expect(screen.getByText('Caro')).toBeTruthy();
    expect(screen.getAllByTestId(/^player-row-/)).toHaveLength(3);
  });

  it('keeps the room-closed subscription and its notice', () => {
    renderLobby();

    act(() => {
      mockSocketHandlers['room-closed']?.({});
    });

    expect(toasts()).toContainEqual(
      expect.objectContaining({ title: 'Sala cerrada', message: 'El host cerró la sala' })
    );
    expect(mockRouterReplace).toHaveBeenCalledWith('/(app)');
  });

  it('reads every color and type value from the design tokens', () => {
    const source = fs.readFileSync(
      path.join(__dirname, '..', 'lobby.tsx'),
      'utf8'
    );

    expect(source).not.toMatch(/constants\/theme/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).not.toMatch(/rgba?\(/);
  });
});
