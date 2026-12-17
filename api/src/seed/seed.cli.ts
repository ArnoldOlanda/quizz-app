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
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  try {
    const seed = app.get(SeedService);

    // An already-seeded database is a no-op, so a repeated deploy script does
    // not need the credentials in its environment.
    if (await seed.isSeeded()) {
      console.log('Database already seeded');
      return;
    }

    const result = await seed.seedDataBase(parseAdminCredentials(process.env));
    console.log(result.message);
  } finally {
    await app.close();
  }
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
