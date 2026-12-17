import { buildAppLink } from '../../src/auth/app-link';
import { AuthService } from '../../src/auth/services/auth.service';
import { PasswordResetTokenService } from '../../src/auth/services/passwordResetToken.service';

describe('buildAppLink', () => {
  it.each([
    ['app://', 'reset-password', 'app://reset-password?token=abc'],
    ['https://x.com/', 'reset-password', 'https://x.com/reset-password?token=abc'],
    ['https://x.com', 'activate', 'https://x.com/activate?token=abc'],
    ['app://', 'activate', 'app://activate?token=abc'],
  ])('joins %s + %s', (base, path, expected) => {
    expect(buildAppLink(base, path, 'abc')).toBe(expected);
  });

  it('url-encodes the token', () => {
    expect(buildAppLink('app://', 'activate', 'a b&c')).toBe(
      'app://activate?token=a%20b%26c',
    );
  });
});

describe('AuthService.generateActivationUrl', () => {
  const make = (base: string) => {
    const svc = Object.create(AuthService.prototype);
    svc.configService = {
      get: jest.fn((k: string) =>
        k === 'APP_LINK_BASE' ? base : 'http://frontend.test',
      ),
    };
    return svc;
  };

  it('builds a deep link from APP_LINK_BASE', () => {
    expect(make('app://').generateActivationUrl('tok')).toBe(
      'app://activate?token=tok',
    );
  });

  it('normalizes a trailing slash on https bases', () => {
    expect(make('https://x.com/').generateActivationUrl('tok')).toBe(
      'https://x.com/activate?token=tok',
    );
  });
});

describe('PasswordResetTokenService.forgotPassword', () => {
  it('queues an email with a reset deep link', async () => {
    const repo = {
      update: jest.fn(),
      create: jest.fn((v) => v),
      save: jest.fn(),
    };
    const queue = { add: jest.fn() };
    const config = { get: jest.fn(() => 'app://') };
    const svc = new PasswordResetTokenService(
      repo as any,
      queue as any,
      config as any,
    );

    await svc.forgotPassword({ id: 'u1', email: 'a@b.c' } as any);

    expect(config.get).toHaveBeenCalledWith('APP_LINK_BASE');
    const [name, data] = queue.add.mock.calls[0];
    expect(name).toBe('send-password-reset-email');
    expect(data.email).toBe('a@b.c');
    expect(data.url).toMatch(/^app:\/\/reset-password\?token=[0-9a-f-]{36}$/);
  });
});
