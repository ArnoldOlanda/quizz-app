import { parseAdminCredentials } from '../../src/seed/admin-credentials';

const STRONG = 'correct-horse-battery';

describe('parseAdminCredentials', () => {
  it('returns the email and password from the environment', () => {
    expect(
      parseAdminCredentials({
        SEED_ADMIN_EMAIL: 'owner@example.com',
        SEED_ADMIN_PASSWORD: STRONG,
      }),
    ).toEqual({ email: 'owner@example.com', password: STRONG });
  });

  it('requires SEED_ADMIN_PASSWORD', () => {
    expect(() =>
      parseAdminCredentials({ SEED_ADMIN_EMAIL: 'owner@example.com' }),
    ).toThrow('SEED_ADMIN_PASSWORD');
  });

  it('requires SEED_ADMIN_EMAIL', () => {
    expect(() =>
      parseAdminCredentials({ SEED_ADMIN_PASSWORD: STRONG }),
    ).toThrow('SEED_ADMIN_EMAIL');
  });

  it('rejects a password shorter than 12 characters', () => {
    expect(() =>
      parseAdminCredentials({
        SEED_ADMIN_EMAIL: 'owner@example.com',
        SEED_ADMIN_PASSWORD: 'short-pass',
      }),
    ).toThrow('SEED_ADMIN_PASSWORD');
  });

  it('rejects an invalid email', () => {
    expect(() =>
      parseAdminCredentials({
        SEED_ADMIN_EMAIL: 'not-an-email',
        SEED_ADMIN_PASSWORD: STRONG,
      }),
    ).toThrow('SEED_ADMIN_EMAIL');
  });
});
