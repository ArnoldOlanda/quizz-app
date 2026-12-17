import { buildCors, CORS } from '../../src/config/cors';

type Cb = (err: Error | null, allow?: boolean) => void;

const check = (
  env: Record<string, string | undefined>,
  origin: string | undefined,
) => {
  const opts = buildCors(env);
  let result: { err: Error | null; allow?: boolean } | undefined;
  (opts.origin as (o: string | undefined, cb: Cb) => void)(origin, (err, allow) => {
    result = { err, allow };
  });
  return result!;
};

describe('buildCors', () => {
  const prod = { NODE_ENV: 'production', CORS_ORIGINS: 'https://a.com, https://b.com' };

  it('allows a listed origin in production', () => {
    expect(check(prod, 'https://b.com')).toEqual({ err: null, allow: true });
  });

  it('rejects an unlisted origin in production', () => {
    expect(check(prod, 'https://evil.com').allow).toBe(false);
  });

  it('allows requests without Origin in production', () => {
    expect(check(prod, undefined)).toEqual({ err: null, allow: true });
  });

  it('allows no browser origin in production when CORS_ORIGINS is unset', () => {
    expect(check({ NODE_ENV: 'production' }, 'https://a.com').allow).toBe(false);
    expect(check({ NODE_ENV: 'production' }, undefined).allow).toBe(true);
  });

  it('allows any origin outside production', () => {
    expect(check({ NODE_ENV: 'development' }, 'http://localhost:8081').allow).toBe(true);
    expect(check({}, 'https://anything.com').allow).toBe(true);
  });

  it('keeps credentials and methods', () => {
    const o = buildCors({});
    expect(o.credentials).toBe(true);
    expect(o.methods).toBe('GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
    expect(CORS.credentials).toBe(true);
  });
});
