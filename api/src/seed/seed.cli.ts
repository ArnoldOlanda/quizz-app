import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { parseAdminCredentials } from './admin-credentials';
import { SeedService } from './seed.service';

/**
 * Seeds roles, permissions and the first admin.
 *
 *   SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=... pnpm seed
 *
 * It runs as a command on the server, not as an HTTP route.
 */
async function run() {
  const credentials = parseAdminCredentials(process.env);
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const result = await app.get(SeedService).seedDataBase(credentials);
    console.log(result.message);
  } finally {
    await app.close();
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
