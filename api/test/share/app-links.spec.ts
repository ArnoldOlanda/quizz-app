import {
  ANDROID_PACKAGE,
  buildAssetLinks,
  buildJoinDeepLink,
  isRoomCode,
  parseFingerprints,
  renderJoinPage,
} from '../../src/share/app-links';

const FP_A = Array.from({ length: 32 }, (_, i) =>
  i.toString(16).padStart(2, '0').toUpperCase(),
).join(':');
const FP_B = FP_A.toLowerCase().replace(/^00/, 'ff');

describe('isRoomCode', () => {
  it.each(['ABCD1234', 'A3B7K9M2', '00000000'])('accepts %s', (code) => {
    expect(isRoomCode(code)).toBe(true);
  });

  it.each([
    'abcd1234',
    'ABCD123',
    'ABCD12345',
    'ABCD 234',
    'ABCD-234',
    '<script>',
    '',
  ])('rejects %p', (code) => {
    expect(isRoomCode(code)).toBe(false);
  });
});

describe('parseFingerprints', () => {
  it('returns an empty list when nothing is configured', () => {
    expect(parseFingerprints(undefined)).toEqual([]);
    expect(parseFingerprints('')).toEqual([]);
    expect(parseFingerprints('  ,  ')).toEqual([]);
  });

  it('splits on commas, trims and upper-cases', () => {
    expect(parseFingerprints(` ${FP_A} , ${FP_B} `)).toEqual([
      FP_A,
      FP_B.toUpperCase(),
    ]);
  });
});

describe('buildAssetLinks', () => {
  it('returns null without fingerprints so the route can answer 404', () => {
    expect(buildAssetLinks([])).toBeNull();
  });

  it('describes the Android package with every fingerprint', () => {
    expect(buildAssetLinks([FP_A, FP_B.toUpperCase()])).toEqual([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: ANDROID_PACKAGE,
          sha256_cert_fingerprints: [FP_A, FP_B.toUpperCase()],
        },
      },
    ]);
  });
});

describe('buildJoinDeepLink', () => {
  it('joins a scheme-only base without doubling the separator', () => {
    expect(buildJoinDeepLink('com.arnoldolanda.quizzapp://', 'ABCD1234')).toBe(
      'com.arnoldolanda.quizzapp://join/ABCD1234',
    );
  });

  it('joins a base that already carries a path', () => {
    expect(buildJoinDeepLink('https://quiz.example.com/', 'ABCD1234')).toBe(
      'https://quiz.example.com/join/ABCD1234',
    );
  });
});

describe('renderJoinPage', () => {
  it('shows the code and links to the app deep link', () => {
    const html = renderJoinPage('ABCD1234', 'com.arnoldolanda.quizzapp://');
    expect(html).toContain('ABCD1234');
    expect(html).toContain('href="com.arnoldolanda.quizzapp://join/ABCD1234"');
    expect(html).toContain('lang="es"');
  });
});
