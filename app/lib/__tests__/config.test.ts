const ORIGINAL_URL = process.env.EXPO_PUBLIC_API_URL;

function loadConfig(): typeof import('../config').config {
  let loaded!: typeof import('../config').config;

  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require('../config').config;
  });

  return loaded;
}

describe('config', () => {
  afterEach(() => {
    if (ORIGINAL_URL === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL;
    } else {
      process.env.EXPO_PUBLIC_API_URL = ORIGINAL_URL;
    }
  });

  it('builds the api and socket urls from EXPO_PUBLIC_API_URL', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';

    expect(loadConfig()).toEqual({
      apiBaseUrl: 'https://api.example.com/api/v1',
      socketUrl: 'https://api.example.com',
    });
  });

  it('ignores trailing slashes in EXPO_PUBLIC_API_URL', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com//';

    expect(loadConfig()).toEqual({
      apiBaseUrl: 'https://api.example.com/api/v1',
      socketUrl: 'https://api.example.com',
    });
  });

  it.each([undefined, '', '   '])(
    'keeps the local development urls when EXPO_PUBLIC_API_URL is %p',
    (value) => {
      if (value === undefined) {
        delete process.env.EXPO_PUBLIC_API_URL;
      } else {
        process.env.EXPO_PUBLIC_API_URL = value;
      }

      expect(loadConfig()).toEqual({
        apiBaseUrl: 'http://192.168.1.100:3000/api/v1',
        socketUrl: 'http://192.168.1.100:3000',
      });
    }
  );
});
