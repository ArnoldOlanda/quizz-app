import { render } from '@testing-library/react-native';

import JoinLinkScreen from '../[code]';
import { useAuthStore } from '@/stores/auth.store';
import { usePendingJoinStore } from '@/stores/pending-join.store';
import { useRoomStore } from '@/stores/room.store';
import { useGameStore } from '@/stores/game.store';
import { useToastStore } from '@/stores/toast.store';

const mockRedirect = jest.fn();
const mockState: { code: string | undefined } = { code: 'ABCD1234' };

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ code: mockState.code }),
  Redirect: (props: { href: string }) => {
    mockRedirect(props.href);
    return null;
  },
}));

/**
 * Receives `https://<api host>/join/<code>` (Android App Link) and
 * `com.arnoldolanda.quizzapp://join/<code>`: it hands the code to the home
 * screen, through login when there is no session.
 */

const toasts = () => useToastStore.getState().toasts;

beforeEach(() => {
  useToastStore.setState({ toasts: [] });
});

describe('JoinLinkScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockState.code = 'ABCD1234';
    usePendingJoinStore.setState({ code: null });
    useAuthStore.setState({ isAuthenticated: true });
    useRoomStore.setState({ room: null, gameId: null });
    useGameStore.getState().reset();
  });

  it('keeps the code and goes home when the person is signed in', () => {
    render(<JoinLinkScreen />);

    expect(usePendingJoinStore.getState().code).toBe('ABCD1234');
    expect(mockRedirect).toHaveBeenCalledWith('/(app)/(tabs)');
  });

  it('keeps the code and goes to login when there is no session', () => {
    useAuthStore.setState({ isAuthenticated: false });

    render(<JoinLinkScreen />);

    expect(usePendingJoinStore.getState().code).toBe('ABCD1234');
    expect(mockRedirect).toHaveBeenCalledWith('/(auth)/login');
  });

  it('keeps the code and goes home when the person waits in a lobby', () => {
    useRoomStore.setState({ room: { id: 'room-1', roomCode: 'OLDROOM1' } as never });

    render(<JoinLinkScreen />);

    expect(usePendingJoinStore.getState().code).toBe('ABCD1234');
    expect(mockRedirect).toHaveBeenCalledWith('/(app)/(tabs)');
  });

  it('does not take the person out of a game in progress: warns and stays in the game', () => {
    useRoomStore.setState({ room: { id: 'room-1', roomCode: 'OLDROOM1' } as never });
    useGameStore.setState({ gameId: 'game-1', phase: 'question' });

    render(<JoinLinkScreen />);

    expect(usePendingJoinStore.getState().code).toBeNull();
    expect(mockRedirect).toHaveBeenCalledWith('/(app)/game/play');
    expect(toasts()).toContainEqual(
        expect.objectContaining({ title: 'Ya estás en una partida', message: expect.stringContaining('termine') })
      );
  });

  it('upper-cases a code typed in lower case', () => {
    mockState.code = 'abcd1234';

    render(<JoinLinkScreen />);

    expect(usePendingJoinStore.getState().code).toBe('ABCD1234');
  });

  it.each(['ABCD123', 'ABCD12345', 'ABCD-234', ''])(
    'ignores the malformed code %p and still goes home',
    (code) => {
      mockState.code = code;

      render(<JoinLinkScreen />);

      expect(usePendingJoinStore.getState().code).toBeNull();
      expect(mockRedirect).toHaveBeenCalledWith('/(app)/(tabs)');
    }
  );
});
