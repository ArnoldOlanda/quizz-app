import { RoomController } from 'src/room/room.controller';
import { RoomService } from 'src/room/room.service';

describe('RoomController', () => {
  let service: jest.Mocked<Pick<RoomService, 'create' | 'findByCode' | 'findOne'>>;
  let controller: RoomController;

  beforeEach(() => {
    service = {
      create: jest.fn().mockResolvedValue({ id: 'r' }),
      findByCode: jest.fn().mockResolvedValue({ id: 'r' }),
      findOne: jest.fn().mockResolvedValue({ id: 'r' }),
    };
    controller = new RoomController(service as unknown as RoomService);
  });

  it('guards the whole controller with the JWT guard (S1)', () => {
    expect(Reflect.getMetadata('__guards__', RoomController)).toHaveLength(3);
  });

  it('takes the host from the authenticated user (S5)', async () => {
    const dto = { quizId: '11111111-1111-4111-8111-111111111111' };
    await controller.create(dto, 'u1');
    expect(service.create).toHaveBeenCalledWith(dto, 'u1');
  });

  it('keeps reads delegating unchanged (S6)', async () => {
    await controller.findByCode('ABC');
    await controller.findOne('r');
    expect(service.findByCode).toHaveBeenCalledWith('ABC');
    expect(service.findOne).toHaveBeenCalledWith('r');
  });
});
