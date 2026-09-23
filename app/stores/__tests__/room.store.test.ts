import { useRoomStore } from '../room.store';
import { RoomStatus } from '@/types';
import type { Difficulty, Room, RoomPlayer } from '@/types';

const initialState = {
  room: null,
  quiz: null,
  selectedQuiz: null,
  gameId: null,
  isHost: false,
};

const resetStore = () => {
  useRoomStore.setState({ ...initialState });
};

const makePlayer = (id: string, name = `Player ${id}`): RoomPlayer =>
  ({ id, name }) as unknown as RoomPlayer;

const makeRoom = (players: RoomPlayer[] = []): Room =>
  ({
    id: 'room-1',
    code: 'ABCD',
    status: RoomStatus.WAITING,
    players,
  }) as unknown as Room;

describe('useRoomStore', () => {
  beforeEach(() => {
    resetStore();
  });

  describe('initial state', () => {
    it('starts with all fields null/false', () => {
      expect(useRoomStore.getState()).toMatchObject(initialState);
    });
  });

  describe('simple setters', () => {
    it('setRoom stores the room', () => {
      const room = makeRoom();
      useRoomStore.getState().setRoom(room);
      expect(useRoomStore.getState().room).toBe(room);
    });

    it('setQuiz stores the quiz', () => {
      const quiz = { id: 'q1', title: 'Capitals' };
      useRoomStore.getState().setQuiz(quiz as never);
      expect(useRoomStore.getState().quiz).toBe(quiz);
    });

    it('setSelectedQuiz stores or clears the selected quiz', () => {
      const selected = {
        id: 'q1',
        name: 'Capitals',
        difficulty: 'easy' as Difficulty,
        totalQuestions: 5,
      };
      useRoomStore.getState().setSelectedQuiz(selected);
      expect(useRoomStore.getState().selectedQuiz).toEqual(selected);

      useRoomStore.getState().setSelectedQuiz(null);
      expect(useRoomStore.getState().selectedQuiz).toBeNull();
    });

    it('setGameId stores the game id', () => {
      useRoomStore.getState().setGameId('game-456');
      expect(useRoomStore.getState().gameId).toBe('game-456');
    });

    it('setIsHost toggles the isHost flag', () => {
      useRoomStore.getState().setIsHost(true);
      expect(useRoomStore.getState().isHost).toBe(true);

      useRoomStore.getState().setIsHost(false);
      expect(useRoomStore.getState().isHost).toBe(false);
    });
  });

  describe('addPlayer', () => {
    it('appends a player to the room player list', () => {
      useRoomStore.getState().setRoom(makeRoom([]));

      const p = makePlayer('p1', 'Alice');
      useRoomStore.getState().addPlayer(p);

      expect(useRoomStore.getState().room!.players).toEqual([p]);
    });

    it('does not add a duplicate player with the same id', () => {
      useRoomStore.getState().setRoom(makeRoom([]));

      const p = makePlayer('p1', 'Alice');
      useRoomStore.getState().addPlayer(p);
      useRoomStore.getState().addPlayer({ ...p, name: 'Alice 2' });

      expect(useRoomStore.getState().room!.players).toHaveLength(1);
      expect(useRoomStore.getState().room!.players[0]).toBe(p);
    });

    it('is a no-op when there is no room', () => {
      useRoomStore.getState().addPlayer(makePlayer('p1'));
      expect(useRoomStore.getState().room).toBeNull();
    });
  });

  describe('removePlayer', () => {
    it('removes the player with the matching id', () => {
      const p1 = makePlayer('p1', 'Alice');
      const p2 = makePlayer('p2', 'Bob');
      useRoomStore.getState().setRoom(makeRoom([p1, p2]));

      useRoomStore.getState().removePlayer('p1');

      expect(useRoomStore.getState().room!.players).toEqual([p2]);
    });

    it('is a no-op when there is no room', () => {
      useRoomStore.getState().removePlayer('p1');
      expect(useRoomStore.getState().room).toBeNull();
    });
  });

  describe('setPlayers', () => {
    it('replaces the entire player list', () => {
      useRoomStore.getState().setRoom(makeRoom([makePlayer('p1')]));

      const newPlayers = [makePlayer('p2', 'Bob'), makePlayer('p3', 'Carol')];
      useRoomStore.getState().setPlayers(newPlayers);

      expect(useRoomStore.getState().room!.players).toEqual(newPlayers);
    });

    it('is a no-op when there is no room', () => {
      useRoomStore.getState().setPlayers([makePlayer('p1')]);
      expect(useRoomStore.getState().room).toBeNull();
    });
  });

  describe('updateStatus', () => {
    it('updates the room status', () => {
      useRoomStore.getState().setRoom(makeRoom());

      useRoomStore.getState().updateStatus(RoomStatus.IN_PROGRESS);

      expect(useRoomStore.getState().room!.status).toBe(RoomStatus.IN_PROGRESS);
    });

    it('is a no-op when there is no room', () => {
      useRoomStore.getState().updateStatus(RoomStatus.IN_PROGRESS);
      expect(useRoomStore.getState().room).toBeNull();
    });
  });

  describe('clearRoom', () => {
    it('resets all room state to its initial values', () => {
      useRoomStore.getState().setRoom(makeRoom([makePlayer('p1')]));
      useRoomStore.getState().setIsHost(true);
      useRoomStore.getState().setGameId('g-1');
      useRoomStore.getState().setSelectedQuiz({
        id: 'q1',
        name: 'Quiz',
        difficulty: 'easy',
        totalQuestions: 5,
      });

      useRoomStore.getState().clearRoom();

      expect(useRoomStore.getState()).toMatchObject(initialState);
    });
  });
});
