import { create } from 'zustand';

/**
 * A room code that arrived through a join link and has not been used yet.
 *
 * The link can open the app signed out, so the code has to survive the login
 * screen on its way to the home screen, which fills the code field with it
 * and then clears it.
 */
interface PendingJoinState {
  code: string | null;
  setCode: (code: string) => void;
  clear: () => void;
}

export const usePendingJoinStore = create<PendingJoinState>((set) => ({
  code: null,
  setCode: (code) => set({ code }),
  clear: () => set({ code: null }),
}));
