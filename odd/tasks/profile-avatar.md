# Profile avatar upload (Cloudinary)
Branch: `feat/profile-avatar` · Replicates the payments-app Cloudinary upload (same account, gallery only).
Test runners: `pnpm --filter api test` (jest, needs test DB for DB specs), `pnpm --filter app test -- --runInBand`, `pnpm --filter app exec tsc --noEmit`.

## Specs

S1. "creo que seguimos implementando el perfil de usuario, tenemos para agregar foto? en el proyecto de payments app de engram ya tenemos una implementacion con cloudinary podriamos replicarla?" Check: the signed-in user can upload a profile photo that is stored in Cloudinary and saved in the existing `User.avatar` column.

S2. "es la misma cuenta, solo galeria, vamos" Check: same Cloudinary account (env CLOUDINARY_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET); the app picks from the gallery only (no camera).

A1 — Endpoint `POST /users/me/avatar` (multipart field `file`), JWT only, writes only the caller's own `avatar`. Accepts jpeg/png/webp up to 2 MB; a wrong type or missing file is a 400, an oversized file a 413 (multer limit); both leave `avatar` unchanged.
A2 — One fixed Cloudinary `public_id` per user (folder `quiz-app/avatars`, overwrite) so replacing a photo does not leave orphans.
A3 — No migration: the `avatar` column already exists.
A4 — Profile shows the photo with `expo-image`, the initial stays as fallback.

## Tasks

T1 [done] S1, S2, A1-A3 — inline — API: files module (Cloudinary provider + service), `POST /users/me/avatar`, env validation, tests (jest@29 binary, mocked Cloudinary); commit: see git log (feat(api): upload the profile avatar)
T2 [done] S1, S2, A4 — inline — App: `expo-image-picker`, upload service, profile avatar with change action, tests; commit: see git log (feat(app): change the profile photo from the gallery)

## Log

L1. "es la misma cuenta, solo galeria, vamos" (after the proposal in the previous message).
