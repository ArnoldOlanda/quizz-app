import appJson from '../app.json';

/**
 * The share link only opens the app when Android verifies this filter against
 * https://<host>/.well-known/assetlinks.json, so host, scheme and path have to
 * match what the API serves.
 */
describe('app.json android app links', () => {
  const filters = appJson.expo.android.intentFilters;

  it('declares a verified https filter for the join path of the API host', () => {
    expect(filters).toEqual([
      {
        action: 'VIEW',
        autoVerify: true,
        data: [
          {
            scheme: 'https',
            host: 'api-production-c0685b2d.up.railway.app',
            pathPrefix: '/join/',
          },
        ],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ]);
  });

  it('uses the same host the app talks to in the preview build', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const eas = require('../eas.json');
    const apiUrl = eas.build.preview.env.EXPO_PUBLIC_API_URL as string;

    expect(new URL(apiUrl).host).toBe(filters[0].data[0].host);
  });
});
