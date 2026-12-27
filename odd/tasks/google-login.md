# Google login (native ID token)

Replace the unused web-redirect Google flow with a native flow: the app gets a Google ID token, the API verifies it and signs the user in already activated, so no SMTP is needed for this path. Branch: `feat/google-login`.

## Specs

- S1. `POST /auth/google` with body `{ "idToken": "<google id token>" }`. The API verifies the token with `google-auth-library` (`OAuth2Client.verifyIdToken`, audience = `GOOGLE_CLIENT_ID`, the Web client ID). An invalid, expired or wrong-audience token answers 401. When `GOOGLE_CLIENT_ID` is not configured the endpoint answers 503 and the API still boots.
- S2. The Google account's email must be verified (`email_verified === true`), otherwise 401.
- S3. Unknown email: create the user (`name` from Google, `avatar` = Google picture, `password` = `''`, `isSocialLogin = true`, `socialProvider = 'google'`, `isActive = true`) and persist it.
- S4. Existing active user with that email: sign in, keep their password and `isSocialLogin`, set `socialProvider = 'google'`, fill `avatar` only when empty.
- S5. Existing INACTIVE user (registered by email, never verified): activate it, AND discard the password that unverified registration set (`password = ''`, `isSocialLogin = true`, `socialProvider = 'google'`), so whoever typed the email at sign-up cannot keep a password for an account Google just proved belongs to someone else. Pending email verification tokens do not matter after activation.
- S6. Success response matches the password login: HTTP 200, `{ success: true, data: { user, token } }`, refresh token cookie set exactly as in `login`; `user` never contains the password hash. The token works with `JwtStrategy` (payload `{ id, name, email }`).
- S7. The old redirect flow goes away: `GET /auth/google`, `GET /auth/google/callback`, `GoogleStrategy`, `socialProviderSignIn`, `SocialProviderUser`, `passport-google-oauth20` and the `GOOGLE_CLIENT_SECRET` / `GOOGLE_CALLBACK_URL` validation. `GOOGLE_CLIENT_ID` stays optional. `.env*` files are not read or edited.
- S8. Password login for a social user (empty password) still answers 401 `Invalid credentials`; forgot/change password for social users stays rejected.
- S9. App: login and register screens show a "Continuar con Google" action (Mesa de ronda primitives, written states). It uses `@react-native-google-signin/google-signin` with `webClientId` from `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, posts the ID token to `/auth/google` and stores the session like a normal login. A cancelled sign-in shows nothing; a failure shows a written message. Missing client ID: the action explains it is not available instead of crashing. The config plugin is registered in `app/app.json`.
- S10. Docs: root README and API READMEs describe the Google variables (`GOOGLE_CLIENT_ID` on the API, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` in the app) and the Google Cloud steps (Web client + Android client with the EAS SHA-1). The "Login con Google" pending row is updated.
- S11. Tests assert behavior through the public interface, existing assertions are not weakened, API `tsc --noEmit` and the touched app tests pass. The DB-backed `auth.service.spec.ts` case for social sign-in is replaced by mock-based unit tests (no Postgres available here).

## Tasks

- T1 (S1-S8, S11): API endpoint, verifier, service logic, removals. Route: inline, test-first. Risk: item 2 (auth). Commit: 81ff8fd
- T2 (S9, S11): app service, hook, screens, plugin. Route: inline, test-first. Commit: 3f495d4
- T3 (S10): docs. Route: inline. Commit: pending

## Log

- L1 (user, verbatim): "ya la probe esta funcional, solo que el registro nos queda apagadio porque no tenemos smtp, pero ahora configuremos el login con google ya que por ese camino el usuario quedaria activado automaticamente o como se definio?"
- L2 (user, verbatim): "dale" — approving the proposed plan: auto-activate on Google sign-in when Google marks the email verified; native ID-token flow (`@react-native-google-signin/google-signin` + `POST /auth/google` verified with `google-auth-library`); remove the Passport redirect flow; user supplies Google Cloud setup (Web client + Android client with EAS SHA-1).
- L3 (finding): the old `socialProviderSignIn` never saved new users, never set `isActive`, and linked by email without checking Google's `email_verified`. S5 closes the squatting case (attacker pre-registers the victim's email with their own password, victim later signs in with Google).
- L4 (slice boundary): T1 (81ff8fd, auth risk, own commit) and T2 (3f495d4) are separate review slices; T1 is the native review candidate. The ~1000 changed lines on the branch are mostly the removed Passport flow, new tests and the app screens.
