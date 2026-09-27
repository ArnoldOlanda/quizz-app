import { create } from 'zustand';
import type { Difficulty, Room, RoomPlayer, Quiz } from '@/types';
import { RoomStatus } from '@/types';

interface SelectedQuiz {
  id: string;
  name: string;
  difficulty: Difficulty;
  totalQuestions: number;
}

interface RoomState {
  room: Room | null;
  quiz: Quiz | null;
  selectedQuiz: SelectedQuiz | null;
  gameId: string | null;
  isHost: boolean;

  setRoom: (room: Room) => void;
  setQuiz: (quiz: Quiz) => void;
  setSelectedQuiz: (quiz: SelectedQuiz | null) => void;
  setGameId: (gameId: string) => void;
  setIsHost: (isHost: boolean) => void;
  addPlayer: (player: RoomPlayer) => void;
  removePlayer: (playerId: string) => void;
  setPlayers: (players: RoomPlayer[]) => void;
  updateStatus: (status: RoomStatus) => void;
  /**
   * Atomic setter used by the host create-room flow: room + gameId +
   * selectedQuiz must stay in sync so the lobby can render correctly on
   * the first frame after navigation.
   */
  setRoomWithQuiz: (room: Room, gameId: string, quiz: SelectedQuiz) => void;
  clearRoom: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  room: null,
  quiz: null,
  selectedQuiz: null,
  gameId: null,
  isHost: false,

  setRoom: (room) => set({ room }),

  setQuiz: (quiz) => set({ quiz }),

  setSelectedQuiz: (selectedQuiz) => set({ selectedQuiz }),

  setGameId: (gameId) => set({ gameId }),

  setIsHost: (isHost) => set({ isHost }),

  addPlayer: (player) =>
    set((state) => {
      if (!state.room) return state;
      const exists = state.room.players.some((p) => p.id === player.id);
      if (exists) return state;
      return {
        room: {
          ...state.room,
          players: [...state.room.players, player],
        },
      };
    }),

  removePlayer: (playerId) =>
    set((state) => {
      if (!state.room) return state;
      return {
        room: {
          ...state.room,
          players: state.room.players.filter((p) => p.id !== playerId),
        },
      };
    }),

  setPlayers: (players) =>
    set((state) => {
      if (!state.room) return state;
      return {
        room: {
          ...state.room,
          players,
        },
      };
    }),

  updateStatus: (status) =>
    set((state) => {
      if (!state.room) return state;
      return {
        room: {
          ...state.room,
          status,
        },
      };
    }),

  setRoomWithQuiz: (room, gameId, quiz) => set({ room, gameId, selectedQuiz: quiz }),

  clearRoom: () =>
    set({
      room: null,
      quiz: null,
      selectedQuiz: null,
      gameId: null,
      isHost: false,
    }),
}));
