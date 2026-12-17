import { isEmail } from 'class-validator';

export const MIN_ADMIN_PASSWORD_LENGTH = 12;

export interface AdminCredentials {
  email: string;
  password: string;
}

/**
 * The admin account is created from the operator's own credentials, never from
 * a value baked into the code, so a fresh deployment has no known password.
 */
export function parseAdminCredentials(
  env: Record<string, string | undefined>,
): AdminCredentials {
  const email = env.SEED_ADMIN_EMAIL?.trim();
  const password = env.SEED_ADMIN_PASSWORD;
  const problems: string[] = [];

  if (!email || !isEmail(email)) {
    problems.push('SEED_ADMIN_EMAIL: must be a valid email address');
  }

  if (!password || password.length < MIN_ADMIN_PASSWORD_LENGTH) {
    problems.push(
      `SEED_ADMIN_PASSWORD: must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters`,
    );
  }

  if (problems.length > 0) {
    throw new Error(`Invalid seed credentials:\n${problems.join('\n')}`);
  }

  return { email: email as string, password: password as string };
}
