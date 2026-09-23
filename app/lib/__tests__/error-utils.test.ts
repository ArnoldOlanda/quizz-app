import axios from 'axios';

import { getErrorMessage } from '../error-utils';

const isAxiosErrorSpy = jest.spyOn(axios, 'isAxiosError');

const makeAxiosError = (data: unknown, message?: string) => ({
  response: { data },
  message: message ?? 'Request failed',
});

describe('getErrorMessage', () => {
  afterEach(() => {
    isAxiosErrorSpy.mockReset();
  });

  describe('when the error is an AxiosError', () => {
    beforeEach(() => {
      isAxiosErrorSpy.mockReturnValue(true);
    });

    it('joins array messages from data.data.message (NestJS validation shape)', () => {
      const error = makeAxiosError({
        data: { message: ['email must be valid', 'password too short'] },
      });
      expect(getErrorMessage(error)).toBe('email must be valid, password too short');
    });

    it('returns a string from data.data.message', () => {
      const error = makeAxiosError({ data: { message: 'User not found' } });
      expect(getErrorMessage(error)).toBe('User not found');
    });

    it('joins array messages from data.message when data.data.message is absent', () => {
      const error = makeAxiosError({ message: ['one', 'two'] });
      expect(getErrorMessage(error)).toBe('one, two');
    });

    it('returns a string from data.message when data.data.message is absent', () => {
      const error = makeAxiosError({ message: 'Top-level message' });
      expect(getErrorMessage(error)).toBe('Top-level message');
    });

    it('falls back to the axios message when the response has no message fields', () => {
      const error = makeAxiosError({}, 'Network Error');
      expect(getErrorMessage(error)).toBe('Network Error');
    });

    it('falls back to "Error de conexión" when both the response and the axios message are empty', () => {
      const error = makeAxiosError({}, '');
      expect(getErrorMessage(error)).toBe('Error de conexión');
    });
  });

  describe('when the error is not an AxiosError', () => {
    beforeEach(() => {
      isAxiosErrorSpy.mockReturnValue(false);
    });

    it('returns the message of a generic Error', () => {
      expect(getErrorMessage(new Error('boom'))).toBe('boom');
    });

    it('returns "Error desconocido" for non-Error values', () => {
      expect(getErrorMessage('just a string')).toBe('Error desconocido');
      expect(getErrorMessage(null)).toBe('Error desconocido');
      expect(getErrorMessage(undefined)).toBe('Error desconocido');
      expect(getErrorMessage(42)).toBe('Error desconocido');
      expect(getErrorMessage({ weird: 'object' })).toBe('Error desconocido');
    });
  });
});
