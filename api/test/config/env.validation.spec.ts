import 'reflect-metadata';
import { validate } from '../../src/config/env.validation';

const STRONG_SECRET = 'a'.repeat(32);

const baseEnv = (overrides: Record<string, unknown> = {}) => ({
  PORT: '3000',
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USER: 'user',
  DB_PASSWORD: 'password',
  DB_NAME: 'db',
  JWT_SECRET: STRONG_SECRET,
  REFRESH_TOKEN_SECRET: 'b'.repeat(32),
  FRONTEND_URL: 'https://quiz.example.com',
  APP_LINK_BASE: 'app://',
  MAIL_HOST: 'smtp.example.com',
  MAIL_PORT: '587',
  MAIL_USER: 'mailer',
  MAIL_PASS: 'mailer-pass',
  THROTTLE_TTL: '60000',
  THROTTLE_LIMIT: '10',
  ...overrides,
});

describe('validate (environment)', () => {
  it('accepts a complete production environment with strong secrets', () => {
    expect(() => validate(baseEnv({ NODE_ENV: 'production' }))).not.toThrow();
  });

  it.each(['JWT_SECRET', 'REFRESH_TOKEN_SECRET'])(
    'rejects a production %s shorter than 32 characters',
    (name) => {
      expect(() =>
        validate(baseEnv({ NODE_ENV: 'production', [name]: 'short-secret' })),
      ).toThrow(name);
    },
  );

  it('rejects a production environment that reuses one secret for both tokens', () => {
    expect(() =>
      validate(
        baseEnv({
          NODE_ENV: 'production',
          JWT_SECRET: STRONG_SECRET,
          REFRESH_TOKEN_SECRET: STRONG_SECRET,
        }),
      ),
    ).toThrow('REFRESH_TOKEN_SECRET');
  });

  it('keeps short secrets valid outside production', () => {
    expect(() =>
      validate(
        baseEnv({
          NODE_ENV: 'dev',
          JWT_SECRET: 'dev',
          REFRESH_TOKEN_SECRET: 'dev-refresh',
        }),
      ),
    ).not.toThrow();
  });

  it('still rejects a missing JWT_SECRET', () => {
    expect(() => validate(baseEnv({ JWT_SECRET: undefined }))).toThrow(
      'JWT_SECRET',
    );
  });

  it.each(['app://', 'https://quiz.example.com/', 'exp+quiz://'])(
    'accepts APP_LINK_BASE %s',
    (value) => {
      expect(() => validate(baseEnv({ APP_LINK_BASE: value }))).not.toThrow();
    },
  );

  it.each([undefined, '', 'app', '//x.com', '1app://', 'app:///'])(
    'rejects APP_LINK_BASE %p',
    (value) => {
      expect(() => validate(baseEnv({ APP_LINK_BASE: value }))).toThrow(
        'APP_LINK_BASE',
      );
    },
  );

  it('rejects a cleartext http APP_LINK_BASE in production', () => {
    expect(() =>
      validate(baseEnv({ NODE_ENV: 'production', APP_LINK_BASE: 'http://quiz.example.com' })),
    ).toThrow('APP_LINK_BASE');
  });

  it('accepts https and custom-scheme APP_LINK_BASE in production, and http outside it', () => {
    expect(() =>
      validate(baseEnv({ NODE_ENV: 'production', APP_LINK_BASE: 'https://quiz.example.com' })),
    ).not.toThrow();
    expect(() =>
      validate(baseEnv({ NODE_ENV: 'production', APP_LINK_BASE: 'app://' })),
    ).not.toThrow();
    expect(() =>
      validate(baseEnv({ NODE_ENV: 'dev', APP_LINK_BASE: 'http://localhost:8081' })),
    ).not.toThrow();
  });

  it('keeps FRONTEND_URL required', () => {
    expect(() => validate(baseEnv({ FRONTEND_URL: undefined }))).toThrow(
      'FRONTEND_URL',
    );
  });
});

describe('validate (ANDROID_APP_SHA256_FINGERPRINTS)', () => {
  const FP = Array.from({ length: 32 }, () => 'AB').join(':');

  it('is optional', () => {
    expect(() => validate(baseEnv())).not.toThrow();
  });

  it('accepts one or several colon-separated SHA-256 fingerprints', () => {
    expect(() =>
      validate(baseEnv({ ANDROID_APP_SHA256_FINGERPRINTS: FP })),
    ).not.toThrow();
    expect(() =>
      validate(
        baseEnv({ ANDROID_APP_SHA256_FINGERPRINTS: `${FP}, ${FP.toLowerCase()}` }),
      ),
    ).not.toThrow();
  });

  it.each([
    'AB:CD',
    'not-a-fingerprint',
    FP.slice(0, -3),
    '',
    FP + ',',
    FP + String.fromCharCode(10),
    FP.split(':').join('-'),
    'AB'.repeat(32),
  ])(
    'rejects the malformed value %p',
    (value) => {
      expect(() =>
        validate(baseEnv({ ANDROID_APP_SHA256_FINGERPRINTS: value })),
      ).toThrow('ANDROID_APP_SHA256_FINGERPRINTS');
    },
  );
});
