export interface RedisConnection {
  host: string;
  port: number;
  password?: string;
}

interface ConfigReader {
  get(key: string): string | undefined;
}

/**
 * Connection options shared by every Redis client. Managed Redis (Railway,
 * for one) requires a password, while the local compose Redis has none, so
 * the password is only sent when REDIS_PASSWORD is set and not empty.
 */
export function buildRedisConnection(config: ConfigReader): RedisConnection {
  const connection: RedisConnection = {
    host: config.get('REDIS_HOST') as string,
    port: +(config.get('REDIS_PORT') || 6379),
  };

  const password = config.get('REDIS_PASSWORD');
  if (password) {
    connection.password = password;
  }

  return connection;
}
