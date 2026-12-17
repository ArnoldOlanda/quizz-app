// Mock @/lib BEFORE importing the hook — useAuthStore's setAuth action calls
// tokenStorage.setAccessToken + connectSocket, so without this mock the real
// expo-secure-store / socket.io-client paths get exercised.
jest.mock('@/lib', () => ({
  tokenStorage: {
    setAccessToken: jest.fn().mockResolvedValue(undefined),
    removeAccessToken: jest.fn().mockResolvedValue(undefined),
    getAccessToken: jest.fn(),
  },
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
}));

jest.mock('@/services/auth.service', () => ({
  authService: {
    login: jest.fn(),
    register: jest.fn(),
    activateAccount: jest.fn(),
    resendVerificationEmail: jest.fn(),
    forgotPassword: jest.fn(),
    validateResetToken: jest.fn(),
    resetPassword: jest.fn(),
    refreshToken: jest.fn(),
  },
}));

import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import {
  useActivateAccount,
  useForgotPassword,
  useLogin,
  useRegister,
  useResendVerificationEmail,
  useResetPassword,
  useValidateResetToken,
} from '../use-auth';

const mockedAuthService = jest.mocked(authService);

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(QueryClientProvider, { client: createTestQueryClient() }, children);

describe('use-auth hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: true,
    });
  });

  describe('useLogin', () => {
    it('calls authService.login and on success sets the auth state in the store', async () => {
      const user = { id: 'u1', email: 'a@b.com', name: 'A' };
      mockedAuthService.login.mockResolvedValueOnce({
        user,
        token: 'jwt-token',
        refreshToken: 'rt',
      } as never);

      const { result } = renderHook(() => useLogin(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync({
          email: 'a@b.com',
          password: 'pwd',
        } as never);
      });

      expect(mockedAuthService.login).toHaveBeenCalledWith({
        email: 'a@b.com',
        password: 'pwd',
      });
      const s = useAuthStore.getState();
      expect(s.user).toBe(user);
      expect(s.token).toBe('jwt-token');
      expect(s.isAuthenticated).toBe(true);
    });
  });

  describe('useRegister', () => {
    it('delegates the mutation to authService.register', async () => {
      mockedAuthService.register.mockResolvedValueOnce({ id: 'u1' } as never);

      const { result } = renderHook(() => useRegister(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync({
          email: 'a@b.com',
          password: 'pwd',
          name: 'A',
        } as never);
      });

      expect(mockedAuthService.register).toHaveBeenCalledWith({
        email: 'a@b.com',
        password: 'pwd',
        name: 'A',
      });
    });
  });

  describe('useForgotPassword', () => {
    it('delegates the mutation to authService.forgotPassword', async () => {
      mockedAuthService.forgotPassword.mockResolvedValueOnce(undefined as never);

      const { result } = renderHook(() => useForgotPassword(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync({ email: 'a@b.com' } as never);
      });

      expect(mockedAuthService.forgotPassword).toHaveBeenCalledWith({ email: 'a@b.com' });
    });
  });

  describe('useResetPassword', () => {
    it('delegates the mutation to authService.resetPassword', async () => {
      mockedAuthService.resetPassword.mockResolvedValueOnce({ id: 'u1' } as never);

      const { result } = renderHook(() => useResetPassword(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync({
          token: 'tk',
          newPassword: 'np',
          confirmPassword: 'np',
        } as never);
      });

      expect(mockedAuthService.resetPassword).toHaveBeenCalledWith({
        token: 'tk',
        newPassword: 'np',
        confirmPassword: 'np',
      });
    });
  });

  describe('useValidateResetToken', () => {
    it('delegates the mutation to authService.validateResetToken', async () => {
      mockedAuthService.validateResetToken.mockResolvedValueOnce(true);

      const { result } = renderHook(() => useValidateResetToken(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync('valid-token');
      });

      expect(mockedAuthService.validateResetToken).toHaveBeenCalledWith('valid-token');
    });
  });

  describe('useActivateAccount', () => {
    it('delegates the mutation to authService.activateAccount', async () => {
      mockedAuthService.activateAccount.mockResolvedValueOnce({} as never);

      const { result } = renderHook(() => useActivateAccount(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync('act-token');
      });

      expect(mockedAuthService.activateAccount).toHaveBeenCalledWith('act-token');
    });
  });

  describe('useResendVerificationEmail', () => {
    it('delegates the mutation to authService.resendVerificationEmail', async () => {
      mockedAuthService.resendVerificationEmail.mockResolvedValueOnce(undefined as never);

      const { result } = renderHook(() => useResendVerificationEmail(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync('a@b.com');
      });

      expect(mockedAuthService.resendVerificationEmail).toHaveBeenCalledWith('a@b.com');
    });
  });
});
