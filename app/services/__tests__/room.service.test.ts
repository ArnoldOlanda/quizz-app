jest.mock('@/lib', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

import { api } from '@/lib';
import { roomService } from '../room.service';
import type { CreateRoomRequest, Room } from '@/types';

const mockedApi = jest.mocked(api);
const ok = <T>(data: T) => ({ data: { data } });

const makeRoom = (overrides: Partial<Room> = {}): Room =>
  ({
    id: 'r1',
    code: 'ABCD',
    status: 'waiting',
    players: [],
    ...overrides,
  }) as Room;

describe('roomService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('POSTs /room with the data and returns the unwrapped room', async () => {
      const data: CreateRoomRequest = { quizId: 'q1' };
      const room = makeRoom({ id: 'r-new' });
      mockedApi.post.mockResolvedValueOnce(ok(room) as never);

      const result = await roomService.create(data);

      expect(mockedApi.post).toHaveBeenCalledWith('/room', data);
      expect(result).toEqual(room);
    });

    it('POSTs /room with undefined body when called without arguments', async () => {
      const room = makeRoom();
      mockedApi.post.mockResolvedValueOnce(ok(room) as never);

      const result = await roomService.create();

      expect(mockedApi.post).toHaveBeenCalledWith('/room', undefined);
      expect(result).toEqual(room);
    });
  });

  describe('findByCode', () => {
    it('GETs /room/code/:code and returns the unwrapped room', async () => {
      const room = makeRoom({ code: 'ABCD' });
      mockedApi.get.mockResolvedValueOnce(ok(room) as never);

      const result = await roomService.findByCode('ABCD');

      expect(mockedApi.get).toHaveBeenCalledWith('/room/code/ABCD');
      expect(result).toEqual(room);
    });
  });

  describe('getById', () => {
    it('GETs /room/:id and returns the unwrapped room', async () => {
      const room = makeRoom();
      mockedApi.get.mockResolvedValueOnce(ok(room) as never);

      const result = await roomService.getById('r1');

      expect(mockedApi.get).toHaveBeenCalledWith('/room/r1');
      expect(result).toEqual(room);
    });
  });
});
