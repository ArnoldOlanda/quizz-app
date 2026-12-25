import { buildRedisConnection } from '../../src/config/redis';

const fromEnv = (env: Record<string, string | undefined>) => ({
  get: (key: string) => env[key],
});

describe('buildRedisConnection', () => {
  it('returns the host and the numeric port', () => {
    expect(
      buildRedisConnection(
        fromEnv({ REDIS_HOST: 'redis.internal', REDIS_PORT: '6380' }),
      ),
    ).toEqual({ host: 'redis.internal', port: 6380 });
  });

  it('falls back to port 6379 when REDIS_PORT is not set', () => {
    expect(buildRedisConnection(fromEnv({ REDIS_HOST: 'localhost' }))).toEqual({
      host: 'localhost',
      port: 6379,
    });
  });

  it('adds the password when REDIS_PASSWORD is set', () => {
    expect(
      buildRedisConnection(
        fromEnv({
          REDIS_HOST: 'redis.internal',
          REDIS_PORT: '6379',
          REDIS_PASSWORD: 's3cret',
        }),
      ),
    ).toEqual({ host: 'redis.internal', port: 6379, password: 's3cret' });
  });

  it('leaves the password out when REDIS_PASSWORD is empty', () => {
    const connection = buildRedisConnection(
      fromEnv({
        REDIS_HOST: 'localhost',
        REDIS_PORT: '6379',
        REDIS_PASSWORD: '',
      }),
    );

    expect(connection).toEqual({ host: 'localhost', port: 6379 });
    expect(connection).not.toHaveProperty('password');
  });
});
