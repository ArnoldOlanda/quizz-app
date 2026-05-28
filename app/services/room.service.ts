import { api } from '@/lib';
import type { ApiResponse, Room, CreateRoomRequest, JoinRoomRequest } from '@/types';

export const roomService = {
  async create(data?: CreateRoomRequest): Promise<Room> {
    const response = await api.post<ApiResponse<Room>>('/room', data);
    return response.data.data;
  },

  async findByCode(roomCode: string): Promise<Room> {
    const response = await api.get<ApiResponse<Room>>(`/room/code/${roomCode}`);
    return response.data.data;
  },

  async getById(id: string): Promise<Room> {
    const response = await api.get<ApiResponse<Room>>(`/room/${id}`);
    return response.data.data;
  },
};
