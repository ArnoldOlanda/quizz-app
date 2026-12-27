import { create } from 'zustand';
import type { User } from '@/types';
import { tokenStorage, connectSocket, disconnectSocket } from '@/lib';
import { signOutFromGoogle } from '@/lib/google-signin';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  setAuth: (user: User, token: string) => Promise<void>;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
  hydrate: (user: User | null, token: string | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  setAuth: async (user, token) => {
    await tokenStorage.setAccessToken(token);
    connectSocket(token);
    set({ user, token, isAuthenticated: true });
  },

  setUser: (user) => set({ user }),

  logout: async () => {
    await tokenStorage.removeAccessToken();
    disconnectSocket();
    await signOutFromGoogle();
    set({ user: null, token: null, isAuthenticated: false });
  },

  hydrate: (user, token) => {
    if (user && token) {
      connectSocket(token);
      set({ user, token, isAuthenticated: true, isLoading: false });
    } else {
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },

  setLoading: (loading) => set({ isLoading: loading }),
}));
