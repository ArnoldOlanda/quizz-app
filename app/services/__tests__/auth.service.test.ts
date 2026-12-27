jest.mock('@/lib', () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

import { api } from '@/lib';
import { authService } from '../auth.service';

const mockedApi = jest.mocked(api);

const ok = <T>(data: T) => ({ data: { data } });

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('POSTs to /auth/login and returns response.data.data', async () => {
      const payload = { email: 'a@b.com', password: 'pwd' };
      const returned = { user: { id: 'u1' }, token: 'tk', refreshToken: 'rt' };
      mockedApi.post.mockResolvedValueOnce(ok(returned) as never);

      const result = await authService.login(payload);

      expect(mockedApi.post).toHaveBeenCalledWith('/auth/login', payload);
      expect(result).toEqual(returned);
    });
  });

  describe('googleLogin', () => {
    it('POSTs the id token to /auth/google and returns response.data.data', async () => {
      const returned = { user: { id: 'u1' }, token: 'tk' };
      mockedApi.post.mockResolvedValueOnce(ok(returned) as never);

      const result = await authService.googleLogin('google-id-token');

      expect(mockedApi.post).toHaveBeenCalledWith('/auth/google', {
        idToken: 'google-id-token',
      });
      expect(result).toEqual(returned);
    });
  });

  describe('register', () => {
    it('POSTs to /auth/register and returns the unwrapped user', async () => {
      const payload = { email: 'a@b.com', password: 'pwd', name: 'A' };
      const user = { id: 'u1', email: 'a@b.com', name: 'A' };
      mockedApi.post.mockResolvedValueOnce(ok({ user }) as never);

      const result = await authService.register(payload);

      expect(mockedApi.post).toHaveBeenCalledWith('/auth/register', payload);
      expect(result).toEqual(user);
    });
  });

  describe('activateAccount', () => {
    it('PATCHes /auth/activate?token=X and returns the unwrapped user', async () => {
      const user = { id: 'u1', email: 'a@b.com', name: 'A' };
      mockedApi.patch.mockResolvedValueOnce(ok({ user }) as never);

      const result = await authService.activateAccount('abc123');

      expect(mockedApi.patch).toHaveBeenCalledWith('/auth/activate?token=abc123');
      expect(result).toEqual(user);
    });
  });

  describe('resendVerificationEmail', () => {
    it('GETs /auth/resend-email-verification?email=X', async () => {
      mockedApi.get.mockResolvedValueOnce(undefined as never);

      await authService.resendVerificationEmail('a@b.com');

      expect(mockedApi.get).toHaveBeenCalledWith('/auth/resend-email-verification?email=a@b.com');
    });
  });

  describe('forgotPassword', () => {
    it('POSTs to /auth/forgot-password with the email payload', async () => {
      const payload = { email: 'a@b.com' };
      mockedApi.post.mockResolvedValueOnce(undefined as never);

      await authService.forgotPassword(payload);

      expect(mockedApi.post).toHaveBeenCalledWith('/auth/forgot-password', payload);
    });
  });

  describe('validateResetToken', () => {
    it('returns true when the GET succeeds', async () => {
      mockedApi.get.mockResolvedValueOnce({} as never);

      const result = await authService.validateResetToken('valid-token');

      expect(mockedApi.get).toHaveBeenCalledWith('/auth/validate-reset-token/valid-token');
      expect(result).toBe(true);
    });

    it('returns false when the GET throws', async () => {
      mockedApi.get.mockRejectedValueOnce(new Error('Network Error'));

      const result = await authService.validateResetToken('invalid-token');

      expect(result).toBe(false);
    });
  });

  describe('resetPassword', () => {
    it('POSTs to /auth/reset-password and returns the unwrapped user', async () => {
      const payload = { token: 'tk', newPassword: 'np' };
      const user = { id: 'u1', email: 'a@b.com', name: 'A' };
      mockedApi.post.mockResolvedValueOnce(ok({ user }) as never);

      const result = await authService.resetPassword(payload);

      expect(mockedApi.post).toHaveBeenCalledWith('/auth/reset-password', payload);
      expect(result).toEqual(user);
    });
  });

  describe('refreshToken', () => {
    it('POSTs /auth/refresh-token with { refresh_token } and returns response.data.data', async () => {
      const returned = { token: 'new-tk', refreshToken: 'new-rt' };
      mockedApi.post.mockResolvedValueOnce(ok(returned) as never);

      const result = await authService.refreshToken('old-rt');

      expect(mockedApi.post).toHaveBeenCalledWith('/auth/refresh-token', { refresh_token: 'old-rt' });
      expect(result).toEqual(returned);
    });
  });
});
