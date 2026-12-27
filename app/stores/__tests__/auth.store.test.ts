jest.mock('@/lib', () => ({
  tokenStorage: {
    setAccessToken: jest.fn().mockResolvedValue(undefined),
    removeAccessToken: jest.fn().mockResolvedValue(undefined),
    getAccessToken: jest.fn(),
  },
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
}));

jest.mock('@/lib/google-signin', () => ({
  signOutFromGoogle: jest.fn().mockResolvedValue(undefined),
}));

import { useAuthStore } from '../auth.store';
import { signOutFromGoogle } from '@/lib/google-signin';
import { tokenStorage, connectSocket, disconnectSocket } from '@/lib';
import type { User } from '@/types';

const mockedTokenStorage = jest.mocked(tokenStorage);
const mockedConnectSocket = jest.mocked(connectSocket);
const mockedDisconnectSocket = jest.mocked(disconnectSocket);

const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
};

const resetStore = () => {
  useAuthStore.setState({ ...initialState });
};

const makeUser = (overrides: Partial<User> = {}): User =>
  ({
    id: 'u1',
    email: 'user@example.com',
    name: 'Test User',
    ...overrides,
  }) as User;

describe('useAuthStore', () => {
  beforeEach(() => {
    resetStore();
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('starts unauthenticated with loading=true', () => {
      expect(useAuthStore.getState()).toMatchObject(initialState);
    });
  });

  describe('setAuth', () => {
    it('persists the token, connects the socket, and updates auth state', async () => {
      const user = makeUser();

      await useAuthStore.getState().setAuth(user, 'jwt-token');

      expect(mockedTokenStorage.setAccessToken).toHaveBeenCalledWith('jwt-token');
      expect(mockedConnectSocket).toHaveBeenCalledWith('jwt-token');
      const s = useAuthStore.getState();
      expect(s.user).toBe(user);
      expect(s.token).toBe('jwt-token');
      expect(s.isAuthenticated).toBe(true);
    });
  });

  describe('setUser', () => {
    it('updates only the user without touching token or auth state', () => {
      useAuthStore.setState({
        user: makeUser({ name: 'Old' }),
        token: 't1',
        isAuthenticated: true,
      });

      const newUser = makeUser({ name: 'New' });
      useAuthStore.getState().setUser(newUser);

      const s = useAuthStore.getState();
      expect(s.user).toBe(newUser);
      expect(s.token).toBe('t1');
      expect(s.isAuthenticated).toBe(true);
    });
  });

  describe('logout', () => {
    it('clears the stored token, disconnects the socket, and clears auth state', async () => {
      useAuthStore.setState({
        user: makeUser(),
        token: 'jwt-token',
        isAuthenticated: true,
      });

      await useAuthStore.getState().logout();

      expect(mockedTokenStorage.removeAccessToken).toHaveBeenCalledTimes(1);
      expect(mockedDisconnectSocket).toHaveBeenCalledTimes(1);
      const s = useAuthStore.getState();
      expect(s.user).toBeNull();
      expect(s.token).toBeNull();
      expect(s.isAuthenticated).toBe(false);
    });

    it('signs out of Google so the next sign-in asks for the account again', async () => {
      useAuthStore.setState({
        user: makeUser(),
        token: 'jwt-token',
        isAuthenticated: true,
      });

      await useAuthStore.getState().logout();

      expect(signOutFromGoogle).toHaveBeenCalledTimes(1);
    });
  });

  describe('hydrate', () => {
    it('connects the socket and sets the full auth state when both user and token are provided', () => {
      const user = makeUser();

      useAuthStore.getState().hydrate(user, 'jwt-token');

      expect(mockedConnectSocket).toHaveBeenCalledWith('jwt-token');
      const s = useAuthStore.getState();
      expect(s.user).toBe(user);
      expect(s.token).toBe('jwt-token');
      expect(s.isAuthenticated).toBe(true);
      expect(s.isLoading).toBe(false);
    });

    it('does NOT connect the socket and stays unauthenticated when only the user is provided', () => {
      const user = makeUser();

      useAuthStore.getState().hydrate(user, null);

      expect(mockedConnectSocket).not.toHaveBeenCalled();
      const s = useAuthStore.getState();
      expect(s.user).toBeNull();
      expect(s.token).toBeNull();
      expect(s.isAuthenticated).toBe(false);
      expect(s.isLoading).toBe(false);
    });

    it('does NOT connect the socket and stays unauthenticated when only the token is provided', () => {
      useAuthStore.getState().hydrate(null, 'jwt-token');

      expect(mockedConnectSocket).not.toHaveBeenCalled();
      const s = useAuthStore.getState();
      expect(s.user).toBeNull();
      expect(s.token).toBeNull();
      expect(s.isAuthenticated).toBe(false);
      expect(s.isLoading).toBe(false);
    });

    it('clears state and stays unauthenticated when both user and token are null', () => {
      useAuthStore.setState({
        user: makeUser(),
        token: 't',
        isAuthenticated: true,
        isLoading: true,
      });

      useAuthStore.getState().hydrate(null, null);

      const s = useAuthStore.getState();
      expect(s.user).toBeNull();
      expect(s.token).toBeNull();
      expect(s.isAuthenticated).toBe(false);
      expect(s.isLoading).toBe(false);
    });
  });

  describe('setLoading', () => {
    it('updates the isLoading flag', () => {
      useAuthStore.setState({ isLoading: true });

      useAuthStore.getState().setLoading(false);

      expect(useAuthStore.getState().isLoading).toBe(false);
    });
  });
});
