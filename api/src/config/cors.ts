import { CorsOptions } from "@nestjs/common/interfaces/external/cors-options.interface";

type CorsEnv = Record<string, string | undefined>;

/**
 * Pure CORS builder. Requests without Origin (native app, curl, server to
 * server) are always allowed. In production only CORS_ORIGINS (comma
 * separated) are allowed; elsewhere any origin is.
 */
export function buildCors(env: CorsEnv): CorsOptions {
    const isProduction = env.NODE_ENV === 'production';
    const allowed = (env.CORS_ORIGINS ?? '')
        .split(',')
        .map((o) => o.trim())
        .filter((o) => o.length > 0);

    return {
        origin: (origin, callback) => {
            if (!origin || !isProduction || allowed.includes(origin)) {
                callback(null, true);
                return;
            }
            callback(null, false);
        },
        methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
        credentials: true,
    };
}

export const CORS: CorsOptions = buildCors(process.env);
