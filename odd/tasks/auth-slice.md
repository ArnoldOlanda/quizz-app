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

T5 [done] S3, S4, S5, S6, S7, S9, A1, A5 — delegated — the three status screens migrated: the reset-password-sent, the reset-password-success and the verify-email screens as empty states on the canvas, the address emphasized in the primary text tier, the resend outcome as a written note and the actions through `AppButton`; focused tests; commit: `36255af`; evidence: RED 23 failing tests against the legacy implementation, GREEN 28 tests in 3 suites, the seven auth suites together green at 86 tests, app lint exit 0 with one pre-existing warning and TypeScript with exactly the 20 pre-existing errors and zero in the touched files.

T6 [done] S2, S3, S8 — inline — the legacy cleanup: the dead scaffolding deleted, the three tests that asserted against the frozen palette rewritten against the semantic tokens, `legacyColors` deleted from the token module, `@/constants/theme` deleted, the detector exemptions of the frozen literals dropped, and the platform insets reserved on the four status screens that were not reading them; commits: `48ed1a3`, `05a5d6c`, `e1ec33f`, `dc73123`, `c17adfe`; evidence: the full app suite green at 46 suites / 503 tests, app lint exit 0 with one pre-existing warning and TypeScript with exactly the 20 pre-existing errors and zero in the touched files.

T7 [done] S1, S3, S4, S5, S6, S7, S8 — inline — the seam checks, the visual verification of the seven auth screens in a real browser at 390×844 against a throwaway mock backend, the `app/DESIGN.md` update and the phase close; commit: `6e370be` plus the phase close; evidence: the full app suite green at 46 suites / 503 tests, the browser walk of the seven screens plus a real login that reached Home, and the temporary web token fallback and the mock backend deleted right after the check.

## Slice boundaries

| Slice | Commits | Scope |
| --- | --- | --- |
| 1 | `c2311b8` | Feature document, Engram mirror, task list. |
| 2 | `31e259b` | Shared auth primitives. |
| 3 | `2793896` | Login and register migrated. |
| 4 | `15e3eca` | Forgot-password and reset-password migrated. |
| 5 | `36255af` | The three status screens migrated. |
| 6 | `48ed1a3`, `05a5d6c`, `e1ec33f`, `dc73123`, `c17adfe` | Legacy scaffolding deleted, frozen palette deleted, platform insets reserved on the status screens, detector exemptions dropped. |
| 7 | `6e370be` | `DESIGN.md` update and phase close. |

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

L11 — 2026-10-31: The three status screens were written by a delegated writer and verified by the parent. Six deviations, all accepted: the centered view of verify-email stretches instead of centering its children, because the action wrapper of `EmptyState` is shrink-to-fit and the full-width resend button would never resolve a definite width; the legacy description and instructions became one description node with the paragraph break kept; the emphasized address uses `colors.text` and the semibold weight from the tokens; the screens carry `testID`s that make the surface and layout assertions real; the failure note takes the `alert` role from the shared status note, which the legacy screen did not have; and the three screens do not read the safe-area insets.

L12 — 2026-10-31: The parent closed the inset gap the writer flagged. S7 asks every screen to read the platform insets, and the three status screens plus the two non-form branches of reset-password did not read them. They now reserve `insets.top` and `insets.bottom` on their centered container, and four tests pin the reserved inset. The gap was never a visual defect on the web build, where the insets are zero; it would have shown on a device with a notch.

L13 — 2026-10-31: The frozen palette is gone for good. The three tests that asserted against it were rewritten against the semantic tokens first, so no test broke while the palette still existed: the difficulty option now pins its neutral surface instead of the absence of a legacy blue, the AI modal now pins the absence of the amber accent, and the token suite now asserts that the module exposes exactly the seven semantic exports. `legacyColors` and the whole `@/constants/theme` module were deleted, and the detector exemptions for the frozen literals were dropped so a future `#444444` is reported again.

L14 — 2026-10-31: The visual check walked the seven auth screens in a real browser at 390×844 against a throwaway mock backend: login, register, forgot-password, the invalid token, the reset form, the reset-password-sent, the reset-password-success and verify-email, including a real resend that wrote “Email reenviado correctamente” on the green zone surface, and a real login that reached Home with the user “Ada Lovelace”. The temporary web token fallback and the mock backend were deleted right after the check, and neither belongs to the repository.

L15 — 2026-10-31: The temporary web token fallback must key off `Platform.OS === 'web'`. Detecting the absence of `SecureStore.getItemAsync` does not work: the web bundle resolves the native `SecureStore` module, whose implementation calls an empty web module and throws. The first version of the fallback silently failed that way and every request died in the axios interceptor before it left the browser, which looked like a broken backend.

L16 — 2026-10-31: Phase five closed. All seven tasks are done, every check is green, the frozen palette and its scaffolding are deleted, and the whole app now runs on the “Mesa de ronda” system. The visual refactor is complete: there is no screen left on the legacy palette.
