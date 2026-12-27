import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';

const verifyIdToken = jest.fn();
jest.mock('google-auth-library', () => ({
  OAuth2Client: jest.fn().mockImplementation(() => ({ verifyIdToken })),
}));

import { GoogleIdTokenService } from 'src/auth/services/google-id-token.service';

const config = (clientId?: string) =>
  ({ get: (key: string) => (key === 'GOOGLE_CLIENT_ID' ? clientId : undefined) }) as any;

describe('GoogleIdTokenService', () => {
  beforeEach(() => verifyIdToken.mockReset());

  it('verifies against the configured client id and maps the payload', async () => {
    verifyIdToken.mockResolvedValue({
      getPayload: () => ({
        email: 'ana@gmail.com',
        email_verified: true,
        name: 'Ana Perez',
        picture: 'https://pic',
      }),
    });

    const result = await new GoogleIdTokenService(config('web-id')).verify('tok');

    expect(verifyIdToken).toHaveBeenCalledWith({
      idToken: 'tok',
      audience: 'web-id',
    });
    expect(result).toEqual({
      email: 'ana@gmail.com',
      emailVerified: true,
      name: 'Ana Perez',
      picture: 'https://pic',
    });
  });

  it('answers 401 when Google rejects the token', async () => {
    verifyIdToken.mockRejectedValue(new Error('Wrong recipient'));

    await expect(
      new GoogleIdTokenService(config('web-id')).verify('tok'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('answers 401 when the payload has no email', async () => {
    verifyIdToken.mockResolvedValue({ getPayload: () => ({ sub: '1' }) });

    await expect(
      new GoogleIdTokenService(config('web-id')).verify('tok'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('answers 503 without calling Google when GOOGLE_CLIENT_ID is not configured', async () => {
    await expect(
      new GoogleIdTokenService(config(undefined)).verify('tok'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(verifyIdToken).not.toHaveBeenCalled();
  });
});
