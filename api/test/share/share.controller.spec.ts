import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { FormatResponseInterceptor } from '../../src/interceptors/formatResponse.interceptor';
import { ShareController } from '../../src/share/share.controller';
import { SHARE_ROUTES_OUTSIDE_PREFIX } from '../../src/share/app-links';

// The first request pays the cold ts-jest compile of the Nest testing stack.
jest.setTimeout(30000);

const FP = Array.from({ length: 32 }, () => 'AB').join(':');

const createApp = async (
  env: Record<string, string | undefined>,
): Promise<INestApplication> => {
  const moduleRef = await Test.createTestingModule({
    controllers: [ShareController],
    providers: [
      {
        provide: ConfigService,
        useValue: { get: (key: string) => env[key] },
      },
    ],
  }).compile();
  const app = moduleRef.createNestApplication();
  // Same wiring as main.ts: global prefix with the share routes excluded, and
  // the response envelope that must NOT wrap these public documents.
  app.setGlobalPrefix('api/v1', { exclude: SHARE_ROUTES_OUTSIDE_PREFIX });
  app.useGlobalInterceptors(new FormatResponseInterceptor());
  await app.init();
  return app;
};

describe('ShareController', () => {
  let app: INestApplication;

  afterEach(async () => {
    await app?.close();
  });

  describe('GET /.well-known/assetlinks.json', () => {
    it('serves the raw statement list, not the API envelope', async () => {
      app = await createApp({ ANDROID_APP_SHA256_FINGERPRINTS: FP });

      const res = await request(app.getHttpServer())
        .get('/.well-known/assetlinks.json')
        .expect(200)
        .expect('Content-Type', /application\/json/);

      expect(res.body).toEqual([
        {
          relation: ['delegate_permission/common.handle_all_urls'],
          target: {
            namespace: 'android_app',
            package_name: 'com.arnoldolanda.quizzapp',
            sha256_cert_fingerprints: [FP],
          },
        },
      ]);
    });

    it('answers 404 while no fingerprint is configured', async () => {
      app = await createApp({});

      await request(app.getHttpServer())
        .get('/.well-known/assetlinks.json')
        .expect(404);
    });
  });

  describe('GET /join/:roomCode', () => {
    const env = { APP_LINK_BASE: 'com.arnoldolanda.quizzapp://' };

    it('serves a plain HTML page with the code and the app link', async () => {
      app = await createApp(env);

      const res = await request(app.getHttpServer())
        .get('/join/ABCD1234')
        .expect(200)
        .expect('Content-Type', /text\/html/);

      expect(res.text).toContain('ABCD1234');
      expect(res.text).toContain(
        'href="com.arnoldolanda.quizzapp://join/ABCD1234"',
      );
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['content-security-policy']).toContain(
        "default-src 'none'",
      );
    });

    it('decodes an escaped character and still validates the code', async () => {
      app = await createApp(env);

      const res = await request(app.getHttpServer())
        .get('/join/ABCD%31234')
        .expect(200);

      expect(res.text).toContain('ABCD1234');
    });

    it('is not reachable under the API prefix', async () => {
      app = await createApp(env);

      await request(app.getHttpServer()).get('/api/v1/join/ABCD1234').expect(404);
    });

    it.each([
      'abcd1234',
      'ABCD123',
      'ABCD12345',
      '%3Cscript%3E',
      '%22%3E%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E',
      'ABCD1234%00',
      'ABCD1234%0A',
      '%E2%80%8BABCD1234',
      '%EF%BC%A1%EF%BC%A2%EF%BC%A3%EF%BC%A4%EF%BC%91%EF%BC%92%EF%BC%93%EF%BC%94',
      'A'.repeat(5000),
      '..%2F..%2Fetc%2Fpasswd',
      'ABCD1234.json',
    ])(
      'answers 404 for the invalid code %s and echoes nothing',
      async (code) => {
        app = await createApp(env);

        const res = await request(app.getHttpServer())
          .get(`/join/${code}`)
          .expect(404);

        expect(res.text).not.toContain('<script>');
        expect(res.text).not.toContain(code);
      },
    );
  });
});
