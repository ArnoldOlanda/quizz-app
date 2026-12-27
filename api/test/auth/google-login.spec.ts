import { UnauthorizedException } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from 'src/auth/services/auth.service';
import { GoogleProfile } from 'src/auth/services/google-id-token.service';
import { User } from 'src/users/entities/user.entity';
import { verifyEncryptedText } from 'src/utils';

const profile = (over: Partial<GoogleProfile> = {}): GoogleProfile => ({
  email: 'ana@gmail.com',
  emailVerified: true,
  name: 'Ana Perez',
  picture: 'https://lh3.googleusercontent.com/ana',
  ...over,
});

const makeUser = (over: Partial<User> = {}): User =>
  ({
    id: 'u-1',
    name: 'Ana',
    email: 'ana@gmail.com',
    avatar: null,
    password: '',
    isActive: true,
    isSocialLogin: false,
    socialProvider: null,
    ...over,
  }) as unknown as User;

const makeRes = () => {
  const res: any = {};
  res.cookie = jest.fn();
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as Response & {
    cookie: jest.Mock;
    status: jest.Mock;
    json: jest.Mock;
  };
};

describe('AuthService.googleSignIn', () => {
  let stored: User | null;
  let repo: any;
  let verifier: { verify: jest.Mock };
  let jwt: { sign: jest.Mock; signAsync: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    stored = null;
    repo = {
      findOneBy: jest.fn(async () => stored),
      create: jest.fn((data) => ({ id: 'new-id', ...data })),
      save: jest.fn(async (u) => {
        stored = u;
        return u;
      }),
    };
    verifier = { verify: jest.fn(async () => profile()) };
    jwt = {
      sign: jest.fn(() => 'access-token'),
      signAsync: jest.fn(async () => 'refresh-token'),
    };
    const config = { get: jest.fn(() => 'refresh-secret') };
    service = new AuthService(
      repo,
      {} as any,
      {} as any,
      {} as any,
      jwt as any,
      config as any,
      verifier as any,
    );
  });

  it('creates an active social user for an unknown email and persists it', async () => {
    const res = makeRes();

    await service.googleSignIn('id-token', res);

    expect(verifier.verify).toHaveBeenCalledWith('id-token');
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(stored).toMatchObject({
      email: 'ana@gmail.com',
      name: 'Ana Perez',
      avatar: 'https://lh3.googleusercontent.com/ana',
      password: '',
      isActive: true,
      isSocialLogin: true,
      socialProvider: 'google',
    });
  });

  it('answers 200 with { success, data: { user, token } } and the refresh cookie, without the password hash', async () => {
    const res = makeRes();

    await service.googleSignIn('id-token', res);

    expect(res.status).toHaveBeenCalledWith(200);
    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(true);
    expect(body.data.token).toBe('access-token');
    expect(body.data.user).toMatchObject({ email: 'ana@gmail.com' });
    expect(body.data.user).not.toHaveProperty('password');
    expect(jwt.sign).toHaveBeenCalledWith({
      id: 'new-id',
      name: 'Ana Perez',
      email: 'ana@gmail.com',
    });
    expect(res.cookie).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-token',
      expect.objectContaining({ httpOnly: true }),
    );
  });

  it('signs in an active user keeping the password and isSocialLogin, linking google and filling an empty avatar', async () => {
    stored = makeUser({ password: 'hash', isSocialLogin: false });
    const res = makeRes();

    await service.googleSignIn('id-token', res);

    expect(repo.create).not.toHaveBeenCalled();
    expect(stored).toMatchObject({
      password: 'hash',
      isSocialLogin: false,
      socialProvider: 'google',
      isActive: true,
      avatar: 'https://lh3.googleusercontent.com/ana',
    });
  });

  it('keeps an existing avatar', async () => {
    stored = makeUser({ avatar: 'https://cdn/own.png' });

    await service.googleSignIn('id-token', makeRes());

    expect(stored!.avatar).toBe('https://cdn/own.png');
  });

  it('activates an inactive user and discards the password set by the unverified sign-up', async () => {
    stored = makeUser({
      isActive: false,
      password: 'attacker-chosen-hash',
    });
    const res = makeRes();

    await service.googleSignIn('id-token', res);

    expect(stored).toMatchObject({
      isActive: true,
      isSocialLogin: true,
      socialProvider: 'google',
      password: '',
    });
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('rejects a Google email that is not verified and creates nothing', async () => {
    verifier.verify.mockResolvedValue(profile({ emailVerified: false }));

    await expect(
      service.googleSignIn('id-token', makeRes()),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(repo.save).not.toHaveBeenCalled();
  });

  it('propagates an invalid token error and creates nothing', async () => {
    verifier.verify.mockRejectedValue(new UnauthorizedException('bad token'));

    await expect(
      service.googleSignIn('nope', makeRes()),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(repo.save).not.toHaveBeenCalled();
  });

  it('falls back to the email local part when Google sends no name', async () => {
    verifier.verify.mockResolvedValue(profile({ name: undefined }));

    await service.googleSignIn('id-token', makeRes());

    expect(stored!.name).toBe('ana');
  });
});

describe('password login for a social user', () => {
  it('an empty stored password never matches any typed password', () => {
    expect(verifyEncryptedText('anything', '')).toBe(false);
    expect(verifyEncryptedText('', '')).toBe(false);
  });
});
