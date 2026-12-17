# Email deep links and CORS allowlist

Last deploy blockers from the review (see `http-auth-ownership.md`, `ws-auth.md`). Branch: `feat/email-links-cors`.

## Specs

- S1. Account activation and password reset emails link into the app with a deep link, not to `FRONTEND_URL/auth/...`. A new required env var `APP_LINK_BASE` holds the base (for example `app://`; later it can be an `https://` base for universal/app links without code changes). Links are built as `<base>/activate?token=<token>` and `<base>/reset-password?token=<token>`, normalizing a trailing slash on the base so there is exactly one `/` between base and path (`app://` + `reset-password` gives `app://reset-password?token=...`, `https://x.com/` gives `https://x.com/reset-password?token=...`). The app's URL scheme is `com.arnoldolanda.app` (`app/app.json`), the Android package name, so it is unique instead of the generic `app` (custom schemes are not owner-verified).
- S2. `APP_LINK_BASE` is validated at boot in `api/src/config/env.validation.ts`: required, a non-empty string with a URI scheme (`^[a-zA-Z][a-zA-Z0-9+.-]*://`). `FRONTEND_URL` stays (it is still used by `auth.controller.ts` for the Google callback flow) and is not removed.
- S3. The link builders are pure and tested: activation URL in `AuthService` (`generateActivationUrl`), reset URL in `PasswordResetTokenService`. Existing behavior of everything else in those services is unchanged.
- S4. The app has a screen that receives the activation deep link: `app/app/(auth)/activate.tsx` (route `/activate`, query param `token`). It calls the existing `authService.activateAccount(token)` (`PATCH /auth/activate?token=`), shows a loading state, a success state with a "Ir a iniciar sesión" action, and an error/invalid-or-missing-token state with a written reason and a way back to login. It follows the "Mesa de ronda" system used by `reset-password.tsx` (shared `AppButton`, `ScreenHeader`/`EmptyState`/`StatusNote` primitives, sentence-case Argentine Spanish copy, written states not color-only). It must be reachable by an unauthenticated user: check the auth guard/redirect logic in `app/app/_layout.tsx` / `app/app/(auth)/_layout.tsx` so the deep link does not bounce to login before the token is consumed, and register the route if the layout lists screens explicitly. The existing `reset-password` screen already consumes `token` from route params and must keep working with the deep link.
- S5. CORS is an allowlist. New optional env `CORS_ORIGINS` (comma-separated origins). Behavior of `api/src/config/cors.ts`: requests with no `Origin` header (native app, curl, server-to-server) are always allowed; when `NODE_ENV` is `production` only origins listed in `CORS_ORIGINS` are allowed (unset means none), otherwise (dev/test) any origin stays allowed as today. `credentials: true` and the methods list are unchanged. `main.ts` keeps calling `app.enableCors(CORS)` or its replacement; the function must be pure and unit-tested with explicit env input (allowed origin, disallowed origin, no origin, production without list, dev).
- S6. Docs: the API README sections (`api/README.md`, `api/README.en.md`) mention `APP_LINK_BASE` and `CORS_ORIGINS` where environment variables are described (only if such a section exists; do not invent a new large section). `api/docker-compose.yml` passes the two variables through to the app service if it enumerates environment variables explicitly. Do NOT read or edit any `.env*` file.
- S7. Tests assert behavior, existing assertions are not weakened, `npx tsc --noEmit -p tsconfig.json` (api) passes, app tests for touched areas pass.

## Tasks

- T1 (S1, S2, S3, S5, S6, S7): API link builders, env validation, CORS allowlist, docs/compose. Route: writer. Commit: pending
- T2 (S4, S7): app activation screen and route access. Route: writer. Commit: pending

## Log

- L1 (user, verbatim): "deberia ser con deeplink" — answering "¿Esos links deben abrir el app con un deep link … o una página web?".
- L2 (caveat to surface): many mail clients (notably Gmail) do not turn a custom-scheme link such as `app://...` into a tappable link, and a deep link does not work when the mail is opened on a computer. `APP_LINK_BASE` is configurable on purpose so an `https://` universal/app-link base can replace it later without code changes; hosting the `assetlinks.json` / `apple-app-site-association` files is out of scope here.
- L3 (user, verbatim): "definamos un esquema de la pp" — read as defining the app's deep link scheme. Chosen: `com.arnoldolanda.app` (the Android package), after the native review flagged the generic `app` scheme as hijackable by another installed app. Changing it needs a new native/dev build; Expo Go uses `exp://` and is unaffected.
