import { plainToInstance } from 'class-transformer';
import {
  IsString,
  IsNumber,
  IsIn,
  IsOptional,
  validateSync,
  IsUrl,
  Matches,
} from 'class-validator';

const MIN_PRODUCTION_SECRET_LENGTH = 32;

class EnvironmentVariables {
  @IsString()
  @IsOptional()
  NODE_ENV?: string;

  @IsNumber()
  PORT!: number;

  // Database
  @IsString()
  DB_HOST!: string;

  @IsNumber()
  DB_PORT!: number;

  @IsString()
  DB_USER!: string;

  @IsString()
  DB_PASSWORD!: string;

  @IsString()
  DB_NAME!: string;

  // JWT
  @IsString()
  JWT_SECRET!: string;

  @IsString()
  REFRESH_TOKEN_SECRET!: string;

  // Frontend
  @IsUrl({ require_tld: false })
  FRONTEND_URL!: string;

  // Deep link base for emailed links (e.g. app:// or https://...)
  @IsString()
  @Matches(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/(?!\/)/, {
    message: 'APP_LINK_BASE must start with a URI scheme such as app://',
  })
  APP_LINK_BASE!: string;

  // SHA-256 certificate fingerprint(s) of the signed Android build, comma separated.
  // Published at /.well-known/assetlinks.json so Android verifies the https join link.
  @IsString()
  @IsOptional()
  @Matches(/^ *(?:[0-9A-F]{2}:){31}[0-9A-F]{2}(?: *, *(?:[0-9A-F]{2}:){31}[0-9A-F]{2})* *$/i, {
    message:
      'ANDROID_APP_SHA256_FINGERPRINTS must be comma-separated SHA-256 fingerprints (AA:BB:...)',
  })
  ANDROID_APP_SHA256_FINGERPRINTS?: string;

  // Email
  @IsString()
  MAIL_HOST!: string;

  @IsNumber()
  MAIL_PORT!: number;

  @IsString()
  MAIL_USER!: string;

  @IsString()
  MAIL_PASS!: string;

  // Rate Limiting
  @IsNumber()
  THROTTLE_TTL!: number;

  @IsNumber()
  THROTTLE_LIMIT!: number;

  // Redis
  @IsString()
  @IsOptional()
  REDIS_HOST!: string;

  @IsNumber()
  @IsOptional()
  REDIS_PORT!: number;

  // Required by managed Redis (e.g. Railway); the local compose Redis has none.
  @IsString()
  @IsOptional()
  REDIS_PASSWORD?: string;

  // AI
  @IsString()
  @IsIn(['deepseek', 'minimax'])
  @IsOptional()
  AI_PROVIDER?: string;

  @IsString()
  @IsOptional()
  DEEPSEEK_API_KEY?: string;

  @IsString()
  @IsOptional()
  DEEPSEEK_MODEL?: string;

  @IsString()
  @IsOptional()
  DEEPSEEK_BASE_URL?: string;

  @IsString()
  @IsOptional()
  MINIMAX_API_KEY?: string;

  @IsString()
  @IsOptional()
  MINIMAX_MODEL?: string;

  @IsString()
  @IsOptional()
  MINIMAX_BASE_URL?: string;

  @IsString()
  @IsOptional()
  MINIMAX_REASONING_EFFORT?: string;

  @IsNumber()
  @IsOptional()
  AI_MAX_TOKENS?: number;

  @IsNumber()
  @IsOptional()
  AI_TEMPERATURE?: number;

  @IsNumber()
  @IsOptional()
  AI_TIMEOUT_MS?: number;

  // Cloudinary (avatar uploads)
  @IsString()
  @IsOptional()
  CLOUDINARY_NAME?: string;

  @IsString()
  @IsOptional()
  CLOUDINARY_API_KEY?: string;

  @IsString()
  @IsOptional()
  CLOUDINARY_API_SECRET?: string;

  // Google Sign-In (Optional): the Web client ID, used as the ID token audience
  @IsString()
  @IsOptional()
  GOOGLE_CLIENT_ID?: string;

}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const missingVars = errors.map((error) => {
      return `${error.property}: ${Object.values(error.constraints || {}).join(', ')}`;
    });

    throw new Error(
      `Environment validation failed:\n${missingVars.join('\n')}`,
    );
  }

  const productionErrors = validateProductionSecrets(validatedConfig);
  if (productionErrors.length > 0) {
    throw new Error(
      `Environment validation failed:\n${productionErrors.join('\n')}`,
    );
  }

  return validatedConfig;
}

/**
 * Production signs sessions with these secrets, so a guessable or shared value
 * is rejected at boot instead of silently weakening every token.
 */
function validateProductionSecrets(config: EnvironmentVariables): string[] {
  if (config.NODE_ENV !== 'production') {
    return [];
  }

  const errors: string[] = [];

  for (const name of ['JWT_SECRET', 'REFRESH_TOKEN_SECRET'] as const) {
    if (config[name].length < MIN_PRODUCTION_SECRET_LENGTH) {
      errors.push(
        `${name}: must be at least ${MIN_PRODUCTION_SECRET_LENGTH} characters in production`,
      );
    }
  }

  if (config.JWT_SECRET === config.REFRESH_TOKEN_SECRET) {
    errors.push(
      'REFRESH_TOKEN_SECRET: must differ from JWT_SECRET in production',
    );
  }

  // Reset and activation tokens travel in this link: never over cleartext http.
  if (/^http:\/\//i.test(config.APP_LINK_BASE)) {
    errors.push('APP_LINK_BASE: must not use cleartext http in production');
  }

  return errors;
}
