import { JwtService } from '@nestjs/jwt';
import { WsAuthService } from 'src/auth/ws/ws-auth.service';

const SECRET = 'test-secret';
const user = { id: 'u1', isActive: true, roles: [] };

function make(found: unknown = user) {
  const userRepository = { findOne: jest.fn().mockResolvedValue(found) };
  const config = { getOrThrow: jest.fn().mockReturnValue(SECRET) };
  const jwt = new JwtService({});
  const service = new WsAuthService(jwt, config as never, userRepository as never);
  return { service, jwt, userRepository, config };
}

const socketWith = (auth: unknown) => ({ handshake: { auth }, data: {} as Record<string, unknown> });

describe('WsAuthService.authenticate', () => {
  it('reads the secret with getOrThrow(JWT_SECRET)', () => {
    const { config } = make();
    expect(config.getOrThrow).toHaveBeenCalledWith('JWT_SECRET');
  });

  it('accepts a valid token, loads the active user and stores it on socket.data.user', async () => {
    const { service, jwt, userRepository } = make();
    const token = jwt.sign({ id: 'u1', name: 'n', email: 'e' }, { secret: SECRET });
    const socket = socketWith({ token });

    const result = await service.authenticate(socket as never);

    expect(result).toBe(user);
    expect(socket.data.user).toBe(user);
    expect(userRepository.findOne).toHaveBeenCalledWith({
      where: { id: 'u1', isActive: true },
      relations: ['roles', 'roles.permissions'],
    });
  });

  it.each([
    ['no auth object', undefined],
    ['no token', {}],
    ['empty token', { token: '' }],
    ['non-string token', { token: 123 }],
  ])('rejects %s without touching the database', async (_n, auth) => {
    const { service, userRepository } = make();
    const socket = socketWith(auth);

    expect(await service.authenticate(socket as never)).toBeNull();
    expect(socket.data.user).toBeUndefined();
    expect(userRepository.findOne).not.toHaveBeenCalled();
  });

  it('rejects a garbage token', async () => {
    const { service, userRepository } = make();
    const socket = socketWith({ token: 'not-a-jwt' });

    expect(await service.authenticate(socket as never)).toBeNull();
    expect(socket.data.user).toBeUndefined();
    expect(userRepository.findOne).not.toHaveBeenCalled();
  });

  it('rejects a token signed with another secret (e.g. the refresh secret)', async () => {
    const { service, jwt } = make();
    const token = jwt.sign({ id: 'u1' }, { secret: 'other-secret' });
    const socket = socketWith({ token });

    expect(await service.authenticate(socket as never)).toBeNull();
    expect(socket.data.user).toBeUndefined();
  });

  it('rejects an expired token', async () => {
    const { service, jwt } = make();
    const token = jwt.sign({ id: 'u1' }, { secret: SECRET, expiresIn: -10 });
    const socket = socketWith({ token });

    expect(await service.authenticate(socket as never)).toBeNull();
    expect(socket.data.user).toBeUndefined();
  });

  it('rejects a valid token whose user is inactive or missing', async () => {
    const { service, jwt } = make(null);
    const token = jwt.sign({ id: 'u1' }, { secret: SECRET });
    const socket = socketWith({ token });

    expect(await service.authenticate(socket as never)).toBeNull();
    expect(socket.data.user).toBeUndefined();
  });
});
