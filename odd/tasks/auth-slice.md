# Auth + cierre — Mesa de ronda

Repository-relative locator: `odd/tasks/auth-slice.md`

Objective: migrate the last screens still on the frozen legacy palette — the seven auth screens — to the shipped "Mesa de ronda" system, delete the frozen palette and the legacy scaffolding it backed, and close the visual refactor.

Branch: `feat/visual-foundation` (carried from phases one to four) · Delivery strategy: `chain_strategy=feature-branch-chain` · Test runner: Windows `cmd.exe` from `E:\dev\quiz-app` using `pnpm --filter app exec jest --runInBand <path>` (add `--forceExit`: the suite does not exit on its own), `pnpm --filter app lint`, `pnpm --filter app exec tsc --noEmit`.

Direction contract: `app/.impeccable/surfaces/app-app-layout-tsx.md` · Design system: `app/DESIGN.md` · Tokens: `app/constants/design-system.ts` · Product truth: `app/PRODUCT.md` · Previous phase: `odd/tasks/authoring-profile-slice.md` (closed at `2b72b35`).

## Specs

S1 — “sigamos con lo ultimo de engram”. Check: phase five continues the “Mesa de ronda” migration from the closed phase-four state on branch `feat/visual-foundation` at `2b72b35`, without reopening `odd/tasks/authoring-profile-slice.md` and without repeating any phase-four task.

S2 — “Borrarlo (recomendado)”. Check: the legacy scaffolding is deleted, not migrated — `app/components/themed-text.tsx`, `app/components/themed-view.tsx`, `app/components/ui/collapsible.tsx`, `app/components/parallax-scroll-view.tsx`, `app/styles/index.ts`, `app/hooks/use-theme-color.ts` and `app/components/__tests__/ThemedText.test.tsx` are removed, and no file references them afterwards.

S3 — “Solo la migración (recomendado)”. Check: the phase migrates the auth screens and deletes the frozen palette. `app/lib/secure-store.ts` is not touched, the web token fallback stays out of the repository, and no behavior outside the auth screens changes.

S4 — “THESIS: The quiz app is a live competition desk, not a dashboard; it refuses repeated blue hero slabs, rainbow action cards, pill-badge noise, and emoji iconography.” Check: the seven auth screens carry no hero slab, no pill badge, no emoji (the “📧”, “✉️”, “❌” and “✓” glyphs are gone), no icon inside a colored square, no gradient and no resting shadow; every color, spacing, radius and type value comes from `@/constants/design-system`.

S5 — “Do spend the amber accent on live-round state only.” Check: the auth screens are not live-round state, so the amber accent appears nowhere in them.

S6 — “Meaning never depends on color alone — every state is written out.” Check: the API failure is a written message on the red zone surface, the resend success is written text without a “✓” glyph, the password control names its action in writing, and the invalid token is written text.

S7 — “Interactive targets must meet at least 44×44 pt on iOS and 48×48 dp on Android.” and “Interactive elements require accessible names and roles.” Check: every migrated control keeps an accessible name and role and meets the minimum target size; the legacy `marginTop: 60` is gone and every screen reads the platform insets.

S8 — “`legacyColors` … is a temporary compatibility surface for the screens that have not been migrated yet … it is deleted when the last screen migrates.” Check: `legacyColors` is deleted from `app/constants/design-system.ts`, the `Colors` re-export of `@/constants/theme` is deleted with the whole module (its `Fonts` export has no consumer), and the two test files that imported the frozen palette are rewritten against the semantic tokens.

S9 — “The auth flow keeps every rule it states today.” Check: the seven screens keep their routes, their copy, their zod messages, their navigation destinations and their params: login → register and forgot-password; register → verify-email with the email param; forgot-password → reset-password-sent with the email param and `router.back()`; reset-password → the token validation states and reset-password-success; reset-password-sent, reset-password-success and verify-email → login.

S10 — “The password field can be revealed.” Check: the password field keeps `secureTextEntry` and a reveal control on login, register and reset-password, and the control is named in writing.

A1 — Assumption: the auth screens mount the shipped primitives: `ScreenHeader` for the title and subtitle, `TextField` for the email and name fields, a shared password field for the password, a shared status note for the API failure and the resend success, `EmptyState` for the three status screens, and `AppButton` for every action.

A2 — Assumption: `TextField` gains an optional `trailing` node so the password control can sit inside the field. The prop is additive: every existing consumer keeps its current appearance, and the field grows its right padding only when the node is present.

A3 — Assumption: `EmptyState` gains an optional `note` node and its `description` accepts a node instead of a string. Both are additive: the existing consumers keep passing a string description and no note.

A4 — Assumption: the authoring screens adopt the same shared note for their API failure, so the app keeps one dialect for a written failure. Their test ids, their colors and their observable behavior do not change.

A5 — Assumption: the auth screens keep the legacy copy verbatim, including the title case: “Iniciar Sesión”, “Crear Cuenta”, “Recuperar Contraseña”, “Nueva Contraseña”, “Contraseña Actualizada”, “Verificá tu email” and “Revisá tu email”.

A6 — Assumption: the password reveal control reads “Mostrar” / “Ocultar” in every screen, replacing the legacy eye icon on login and the legacy “Ver” on register. New visible copy, because a glyph-only control does not write its state out.

A7 — Assumption: phase five continues the branch `feat/visual-foundation`, as the chain strategy chosen in phase one requires; no new branch is created.

## Tasks

T1 [done] S1 — inline — this feature document, its Engram mirror and the visible task list, before the first source write; commit: `c2311b8`.

T2 [done] S2, S4, S6, S7, A1, A2, A3, A4 — inline — the shared primitives the auth screens need: `StatusNote` (a written failure or success on its status surface), `PasswordField` (the shared field with a named "Mostrar" / "Ocultar" reveal control), the optional `trailing` node on `TextField` and the optional `note` node and node description on `EmptyState`, plus the authoring screens adopting the shared note; focused tests for each; commit: `31e259b`; evidence: 24 focused tests green in 4 suites, the authoring suites green at 35 tests after the note swap, app lint exit 0 with one pre-existing warning, and TypeScript with exactly the 20 pre-existing errors and zero in the touched files.

T3 [done] S3, S4, S5, S6, S7, S9, S10, A1, A5, A6 — delegated — the login and register screens migrated: the header through `ScreenHeader` with the platform inset, the fields through `TextField` and the shared password field, the API failure through the shared note, the action through `AppButton`, the two links as underlined written text, and no emoji; focused tests; commit: `2793896`; evidence: RED 26 failing tests against the legacy implementation, GREEN 31 tests in 2 suites, the full app suite green at 41 suites / 445 tests, app lint exit 0 with one pre-existing warning and TypeScript with exactly the 20 pre-existing errors and zero in the touched files.

T4 [done] S3, S4, S5, S6, S7, S9, S10, A1, A5, A6 — delegated — the forgot-password and reset-password screens migrated: the header through `ScreenHeader`, the email through `TextField`, the password through the shared password field, the API failure through the shared note, the actions through `AppButton`, the token validation as a written readout, the invalid token as an `EmptyState` with a written reason and the recovery action, and no emoji; focused tests; commit: `15e3eca`; evidence: RED 26 failing tests against the legacy implementation, GREEN 27 tests in 2 suites, the four auth suites together green at 58 tests, app lint exit 0 with one pre-existing warning and TypeScript with exactly the 20 pre-existing errors and zero in the touched files.

T5 [ ] S3, S4, S5, S6, S7, S9, A1, A5 — delegated — the three status screens migrated: reset-password-sent, reset-password-success and verify-email, the last one keeping its resend action, its written success and its written failure; focused tests.

T6 [ ] S2, S3, S8 — inline — the legacy cleanup: the scaffolding files and their test deleted, `legacyColors` deleted from the token module, `@/constants/theme` deleted, and the two test files that imported the frozen palette rewritten against the semantic tokens.

T7 [ ] S1, S3, S4, S5, S6, S7, S8 — inline — the seam checks, the visual verification in a browser, the `app/DESIGN.md` update, the phase close and the tracker reconciliation.

## Slice boundaries

| Slice | Commits | Scope |
| --- | --- | --- |
| 1 | `c2311b8` | Feature document, Engram mirror, task list. |
| 2 | `31e259b` | Shared auth primitives. |
| 3 | `2793896` | Login and register migrated. |
| 4 | `15e3eca` | Forgot-password and reset-password migrated. |
| 5 | pending | The three status screens migrated. |
| 6 | pending | Legacy scaffolding and frozen palette deleted. |
| 7 | pending | Seam verification, `DESIGN.md` update, phase close, tracker reconciliation. |

## Log

L1 — 2026-10-31: “sigamos con lo ultimo de engram”.

L2 — 2026-10-31: Scope decision. The user selected “Borrarlo (recomendado)” for the legacy scaffolding: `themed-text`, `themed-view`, `ui/collapsible`, `parallax-scroll-view`, `styles/index` and `use-theme-color` are deleted instead of migrated, because no screen uses them and the design system already owns its own primitives.

L3 — 2026-10-31: Scope decision. The user selected “Solo la migración (recomendado)” for the phase: the web-compatible token storage is not part of this phase. `app/lib/secure-store.ts` stays untouched, so the browser verification of this phase needs the same temporary localStorage fallback that the earlier phases used, and the fallback is deleted right after the check.

L4 — 2026-10-31: Phase-four state confirmed from Engram and from the repository: branch `feat/visual-foundation` at `2b72b35`, phase four closed, no pending task. The 130 modified `api/` files remain pre-existing end-of-line-only noise and stay unstaged.

L5 — 2026-10-31: The seven auth screens share one shape: a title, a subtitle, a form and an action. Rather than repeating the structure seven times, the phase mounts the primitives that already exist (`ScreenHeader`, `TextField`, `AppButton`, `EmptyState`) and adds only what the auth screens genuinely need: a named password reveal control, a written failure note and a written success note.

L6 — 2026-10-31: The password reveal control writes “Mostrar” / “Ocultar” instead of the legacy eye icon on login and the legacy “Ver” on register. The icon was a glyph-only control: its meaning was not written out, and the register copy disagreed with the login copy for the same action.

L7 — 2026-10-31: The shared primitives landed in four additive steps, none of which changes an existing consumer: `TextField` gained an optional `trailing` node (the field only grows its right padding when the node is present), `EmptyState` gained an optional `note` node and accepts a node as its description, `StatusNote` writes a failure or a success on its status surface, and `PasswordField` owns the reveal control so the three screens that need it share one control. The authoring screens adopted `StatusNote` for their API failure instead of keeping a second inline dialect of the same band; their test ids and their colors are unchanged and their 35 tests stayed green.

L8 — 2026-10-31: The dead legacy scaffolding was deleted in its own commit (`48ed1a3`) while the screens were still being migrated: `themed-text`, `themed-view`, `ui/collapsible`, `parallax-scroll-view`, `styles/index`, `use-theme-color` and the `ThemedText` test. The cluster had no consumer outside itself, so the deletion could not affect the auth screens in flight.

L9 — 2026-10-31: The login and register screens were written by a delegated writer and verified by the parent. Six deviations, all accepted: the `jest.mock` factory builds its elements with `jest.requireActual` instead of `require`, which keeps the same hoisting semantics without new lint warnings; the `Link` mock clones its child to attach the link role, because the TypeScript overload rejects the plain element; the screens carry `testID`s that make the inset and the spacing assertions meaningful; `react-native-safe-area-context` is mocked with its official jest mock and explicit metrics, so "reads the platform insets" is a real assertion and not a trivially zero one; the root `View` wraps the header and the keyboard-avoiding view instead of the header wrapping the keyboard-avoiding view; and the legacy `flexGrow: 1` on the scroll content is gone, because the root view and the scroll now carry it.

L10 — 2026-10-31: The password recovery screens were written by a delegated writer and verified by the parent. Three deviations, all accepted: the form layout of reset-password was not spelled out in the brief and mirrors the login and forgot-password house style; the invalid-token description drops the legacy hard line break, because the brief stated the sentence in one line; and the local reveal state of the reset form is gone, because the shared password field owns the reveal control. The back action of forgot-password is now an `AppButton` in the ghost variant with the `arrow-back` icon: the words “Volver al login” stay and the arrow of the legacy text moves into the shared icon set.
