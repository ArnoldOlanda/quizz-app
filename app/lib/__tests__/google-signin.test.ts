const mockConfigure = jest.fn();
const mockHasPlayServices = jest.fn();
const mockSignIn = jest.fn();
const mockSignOut = jest.fn();

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: (...args: unknown[]) => mockConfigure(...args),
    hasPlayServices: (...args: unknown[]) => mockHasPlayServices(...args),
    signIn: (...args: unknown[]) => mockSignIn(...args),
    signOut: (...args: unknown[]) => mockSignOut(...args),
  },
}));

const ORIGINAL_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

function load(): typeof import('../google-signin') {
  let loaded!: typeof import('../google-signin');

  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require('../google-signin');
  });

  return loaded;
}

describe('google-signin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHasPlayServices.mockResolvedValue(true);
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = ' web-client.apps.googleusercontent.com ';
  });

  afterEach(() => {
    if (ORIGINAL_ID === undefined) {
      delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    } else {
      process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = ORIGINAL_ID;
    }
  });

  it('reports whether the web client id is configured', () => {
    expect(load().isGoogleSignInConfigured()).toBe(true);

    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = '   ';
    expect(load().isGoogleSignInConfigured()).toBe(false);

    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
    expect(load().isGoogleSignInConfigured()).toBe(false);
  });

  it('configures the native module once with the trimmed web client id and returns the id token', async () => {
    mockSignIn.mockResolvedValue({ type: 'success', data: { idToken: 'tok-1' } });
    const { getGoogleIdToken } = load();

    await expect(getGoogleIdToken()).resolves.toBe('tok-1');
    await expect(getGoogleIdToken()).resolves.toBe('tok-1');

    expect(mockConfigure).toHaveBeenCalledTimes(1);
    expect(mockConfigure).toHaveBeenCalledWith({
      webClientId: 'web-client.apps.googleusercontent.com',
    });
  });

  it('returns null when the user cancels', async () => {
    mockSignIn.mockResolvedValue({ type: 'cancelled', data: null });

    await expect(load().getGoogleIdToken()).resolves.toBeNull();
  });

  it('throws when Google answers without an id token', async () => {
    mockSignIn.mockResolvedValue({ type: 'success', data: { idToken: null } });

    await expect(load().getGoogleIdToken()).rejects.toThrow(
      'Google no devolvió un token de identidad'
    );
  });

  it('throws without touching the native module when the client id is missing', async () => {
    delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

    await expect(load().getGoogleIdToken()).rejects.toThrow(
      'El ingreso con Google no está disponible en esta versión'
    );
    expect(mockConfigure).not.toHaveBeenCalled();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  describe('signOutFromGoogle', () => {
    it('configures the native module and clears the cached Google account', async () => {
      mockSignOut.mockResolvedValue(null);

      await load().signOutFromGoogle();

      expect(mockConfigure).toHaveBeenCalledWith({
        webClientId: 'web-client.apps.googleusercontent.com',
      });
      expect(mockSignOut).toHaveBeenCalledTimes(1);
    });

    it('never rejects, so a Google failure cannot block the app logout', async () => {
      mockSignOut.mockRejectedValue(new Error('play services unavailable'));

      await expect(load().signOutFromGoogle()).resolves.toBeUndefined();
    });

    it('does nothing when Google login is not configured', async () => {
      delete process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

      await load().signOutFromGoogle();

      expect(mockConfigure).not.toHaveBeenCalled();
      expect(mockSignOut).not.toHaveBeenCalled();
    });
  });
});
