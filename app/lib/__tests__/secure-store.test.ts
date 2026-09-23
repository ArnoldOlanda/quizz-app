import * as SecureStore from 'expo-secure-store';

import { tokenStorage } from '../secure-store';

jest.mock('expo-secure-store');

const mockedSecureStore = jest.mocked(SecureStore);

describe('tokenStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getAccessToken', () => {
    it('returns the stored token from expo-secure-store', async () => {
      mockedSecureStore.getItemAsync.mockResolvedValueOnce('jwt-token-123');
      const token = await tokenStorage.getAccessToken();
      expect(token).toBe('jwt-token-123');
      expect(mockedSecureStore.getItemAsync).toHaveBeenCalledWith('access_token');
      expect(mockedSecureStore.getItemAsync).toHaveBeenCalledTimes(1);
    });

    it('returns null when no token is stored', async () => {
      mockedSecureStore.getItemAsync.mockResolvedValueOnce(null);
      const token = await tokenStorage.getAccessToken();
      expect(token).toBeNull();
    });
  });

  describe('setAccessToken', () => {
    it('persists the token under the access_token key', async () => {
      mockedSecureStore.setItemAsync.mockResolvedValueOnce();
      await tokenStorage.setAccessToken('new-jwt-token');
      expect(mockedSecureStore.setItemAsync).toHaveBeenCalledWith('access_token', 'new-jwt-token');
      expect(mockedSecureStore.setItemAsync).toHaveBeenCalledTimes(1);
    });
  });

  describe('removeAccessToken', () => {
    it('deletes the access_token entry from expo-secure-store', async () => {
      mockedSecureStore.deleteItemAsync.mockResolvedValueOnce();
      await tokenStorage.removeAccessToken();
      expect(mockedSecureStore.deleteItemAsync).toHaveBeenCalledWith('access_token');
      expect(mockedSecureStore.deleteItemAsync).toHaveBeenCalledTimes(1);
    });
  });
});
