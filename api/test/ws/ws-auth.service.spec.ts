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

describe('WsAuthService.attach', () => {
  function attachTo(service: WsAuthService) {
    const server = { use: jest.fn() };
    service.attach(server as never);
    const middleware = server.use.mock.calls[0][0] as (s: unknown, n: jest.Mock) => Promise<void>;
    return { server, middleware };
  }

  it('allows a valid token and sets socket.data.user', async () => {
    const { service, jwt } = make();
    const { middleware } = attachTo(service);
    const socket = socketWith({ token: jwt.sign({ id: 'u1' }, { secret: SECRET }) });
    const next = jest.fn();

    await middleware(socket, next);

    expect(socket.data.user).toBe(user);
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it.each([
    ['missing token', {}],
    ['invalid token', { token: 'garbage' }],
  ])('rejects with Unauthorized for %s', async (_n, auth) => {
    const { service } = make();
    const { middleware } = attachTo(service);
    const socket = socketWith(auth);
    const next = jest.fn();

    await middleware(socket, next);

    expect(socket.data.user).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe('Unauthorized');
  });

  it('rejects with Unauthorized when verification throws', async () => {
    const { service, jwt, userRepository } = make();
    userRepository.findOne.mockRejectedValue(new Error('db down'));
    const { middleware } = attachTo(service);
    const socket = socketWith({ token: jwt.sign({ id: 'u1' }, { secret: SECRET }) });
    const next = jest.fn();

    await middleware(socket, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].message).toBe('Unauthorized');
  });

  it('logs an infrastructure failure on the server without leaking it to the client', async () => {
    const { service, jwt, userRepository } = make();
    userRepository.findOne.mockRejectedValue(new Error('db down'));
    const warn = jest
      .spyOn((service as unknown as { logger: { warn: () => void } }).logger, 'warn')
      .mockImplementation(() => undefined);
    const { middleware } = attachTo(service);
    const next = jest.fn();

    await middleware(socketWith({ token: jwt.sign({ id: 'u1' }, { secret: SECRET }) }), next);

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('db down'));
    expect(next.mock.calls[0][0].message).toBe('Unauthorized');
  });

  it('does not register a second middleware on the same server', () => {
    const { service } = make();
    const server = { use: jest.fn() };

    service.attach(server as never);
    service.attach(server as never);

    expect(server.use).toHaveBeenCalledTimes(1);
  });

  it('registers on a different server instance', () => {
    const { service } = make();
    const a = { use: jest.fn() };
    const b = { use: jest.fn() };

    service.attach(a as never);
    service.attach(b as never);

    expect(a.use).toHaveBeenCalledTimes(1);
    expect(b.use).toHaveBeenCalledTimes(1);
  });
});
