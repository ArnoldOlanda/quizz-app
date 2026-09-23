import { api } from '../axios';
import { tokenStorage } from '../secure-store';

jest.mock('../secure-store', () => ({
  tokenStorage: {
    getAccessToken: jest.fn(),
    setAccessToken: jest.fn(),
    removeAccessToken: jest.fn(),
  },
}));

const mockedTokenStorage = jest.mocked(tokenStorage);

const getRequestHandler = () =>
  api.interceptors.request.handlers[0].fulfilled as (
    config: { headers: Record<string, string> },
  ) => Promise<{ headers: Record<string, string> }>;

const getResponseSuccess = () =>
  api.interceptors.response.handlers[0].fulfilled as (response: unknown) => unknown;

const getResponseError = () =>
  api.interceptors.response.handlers[0].rejected as (error: unknown) => Promise<unknown>;

describe('api axios instance', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('request interceptor', () => {
    it('adds an Authorization Bearer header when a token is stored', async () => {
      mockedTokenStorage.getAccessToken.mockResolvedValueOnce('jwt-token-123');
      const config = { headers: {} };

      const result = await getRequestHandler()(config);

      expect(result.headers.Authorization).toBe('Bearer jwt-token-123');
      expect(mockedTokenStorage.getAccessToken).toHaveBeenCalledTimes(1);
    });

    it('does not add an Authorization header when no token is stored', async () => {
      mockedTokenStorage.getAccessToken.mockResolvedValueOnce(null);
      const config = { headers: {} };

      const result = await getRequestHandler()(config);

      expect(result.headers.Authorization).toBeUndefined();
    });

    it('does not add an Authorization header when the stored token is an empty string', async () => {
      mockedTokenStorage.getAccessToken.mockResolvedValueOnce('');
      const config = { headers: {} };

      const result = await getRequestHandler()(config);

      expect(result.headers.Authorization).toBeUndefined();
    });
  });

  describe('response success interceptor', () => {
    it('returns the response unchanged', () => {
      const response = { data: { foo: 'bar' }, status: 200 };

      const result = getResponseSuccess()(response);

      expect(result).toBe(response);
    });
  });

  describe('response error interceptor', () => {
    it('clears the stored token on 401 and rethrows the original error', async () => {
      mockedTokenStorage.removeAccessToken.mockResolvedValueOnce();
      const error = { response: { status: 401 } };

      await expect(getResponseError()(error)).rejects.toBe(error);

      expect(mockedTokenStorage.removeAccessToken).toHaveBeenCalledTimes(1);
    });

    it('does not clear the token on 500 server errors', async () => {
      const error = { response: { status: 500 } };

      await expect(getResponseError()(error)).rejects.toBe(error);

      expect(mockedTokenStorage.removeAccessToken).not.toHaveBeenCalled();
    });

    it('does not clear the token when there is no response object (network error)', async () => {
      const error = { message: 'Network Error' };

      await expect(getResponseError()(error)).rejects.toBe(error);

      expect(mockedTokenStorage.removeAccessToken).not.toHaveBeenCalled();
    });
  });
});
