import { api } from '@/lib';
import type {
  ApiResponse,
  LoginRequest,
  LoginResponseData,
  RegisterRequest,
  User,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  RefreshTokenResponseData,
} from '@/types';

export const authService = {
  async login(data: LoginRequest): Promise<LoginResponseData> {
    const response = await api.post<ApiResponse<LoginResponseData>>('/auth/login', data);
    return response.data.data;
  },

  async googleLogin(idToken: string): Promise<LoginResponseData> {
    const response = await api.post<ApiResponse<LoginResponseData>>('/auth/google', { idToken });
    return response.data.data;
  },

  async register(data: RegisterRequest): Promise<User> {
    const response = await api.post<ApiResponse<{ user: User }>>('/auth/register', data);
    return response.data.data.user;
  },

  async activateAccount(token: string): Promise<User> {
    const response = await api.patch<ApiResponse<{ user: User }>>(`/auth/activate?token=${token}`);
    return response.data.data.user;
  },

  async resendVerificationEmail(email: string): Promise<void> {
    await api.get(`/auth/resend-email-verification?email=${email}`);
  },

  async forgotPassword(data: ForgotPasswordRequest): Promise<void> {
    await api.post('/auth/forgot-password', data);
  },

  async validateResetToken(token: string): Promise<boolean> {
    try {
      await api.get(`/auth/validate-reset-token/${token}`);
      return true;
    } catch {
      return false;
    }
  },

  async resetPassword(data: ResetPasswordRequest): Promise<User> {
    const response = await api.post<ApiResponse<{ user: User }>>('/auth/reset-password', data);
    return response.data.data.user;
  },

  async refreshToken(refreshToken: string): Promise<RefreshTokenResponseData> {
    const response = await api.post<ApiResponse<RefreshTokenResponseData>>('/auth/refresh-token', {
      refresh_token: refreshToken,
    });
    return response.data.data;
  },
};
