jest.mock('@/lib', () => ({
  tokenStorage: {
    setAccessToken: jest.fn().mockResolvedValue(undefined),
    removeAccessToken: jest.fn().mockResolvedValue(undefined),
    getAccessToken: jest.fn(),
  },
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
}));

jest.mock('@/lib/google-signin', () => ({
  getGoogleIdToken: jest.fn(),
  isGoogleSignInConfigured: jest.fn(),
}));

jest.mock('@/services/auth.service', () => ({
  authService: { googleLogin: jest.fn() },
}));

import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { getGoogleIdToken } from '@/lib/google-signin';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/stores/auth.store';
import { useGoogleLogin } from '../use-google-login';

const mockedGetToken = jest.mocked(getGoogleIdToken);
const mockedService = jest.mocked(authService);

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(
    QueryClientProvider,
    {
      client: new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
      }),
    },
    children
  );

describe('useGoogleLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false });
  });

  it('exchanges the google id token for a session and stores it', async () => {
    const user = { id: 'u1', email: 'a@b.com' };
    mockedGetToken.mockResolvedValue('google-token');
    mockedService.googleLogin.mockResolvedValue({ user, token: 'api-token' } as never);

    const { result } = renderHook(() => useGoogleLogin(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(mockedService.googleLogin).toHaveBeenCalledWith('google-token');
    expect(useAuthStore.getState()).toMatchObject({
      user,
      token: 'api-token',
      isAuthenticated: true,
    });
  });

  it('does nothing when the user cancels the google prompt', async () => {
    mockedGetToken.mockResolvedValue(null);

    const { result } = renderHook(() => useGoogleLogin(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(mockedService.googleLogin).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('exposes the failure and keeps the user signed out', async () => {
    mockedGetToken.mockResolvedValue('google-token');
    mockedService.googleLogin.mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useGoogleLogin(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync().catch(() => undefined);
    });

    expect(result.current.error).toBeTruthy();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
