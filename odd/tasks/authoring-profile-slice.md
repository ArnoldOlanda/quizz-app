# Autoría + perfil — Mesa de ronda

Repository-relative locator: `odd/tasks/authoring-profile-slice.md`

Objective: migrate the third vertical slice of the app — the quiz authoring flows (the shared question form, the create screen, the edit screen and the AI generation modal) and the profile tab — from the frozen legacy palette to the shipped "Mesa de ronda" system, mounting the primitives delivered in phase one without changing behavior.

Branch: `feat/visual-foundation` (carried from phases one, two and three) · Delivery strategy: `chain_strategy=feature-branch-chain` · Test runner: Windows `cmd.exe` from `E:\dev\quiz-app` using `pnpm --filter app exec jest --runInBand <path>`, `pnpm --filter app lint`, and `pnpm --filter app exec tsc --noEmit`.

Direction contract: `app/.impeccable/surfaces/app-app-layout-tsx.md` · Design system: `app/DESIGN.md` · Tokens: `app/constants/design-system.ts` · Product truth: `app/PRODUCT.md` · Previous phase: `odd/tasks/library-practice-slice.md` (closed at `5cf5981`).

## Specs

S1. “continuemos con lo ultimo de engram”. Check: phase four continues the “Mesa de ronda” migration from the closed phase-three state on branch `feat/visual-foundation` at `5cf5981`, without reopening `odd/tasks/library-practice-slice.md` and without repeating any phase-three task.

S2. “Autoría + perfil (recomendado)”. Check: exactly five screens are migrated in this phase — `app/components/question-form.tsx` (the shared question form), `app/app/(app)/quiz/create.tsx` (create), `app/app/(app)/quiz/edit/[id].tsx` (edit), `app/components/ai-generate-modal.tsx` (the AI generation modal) and `app/app/(app)/(tabs)/profile.tsx` (the profile tab). The auth screens, `app/components/themed-text.tsx` and `app/components/ui/collapsible.tsx` are not touched in this phase.

S3. “Existing feature screens remain behaviorally and visually unchanged until migrated in later phases.” (phase-one direction contract). Check: the five migrated screens keep their routes, navigation destinations, API calls, store selectors, data shapes, validation rules and messages, user-visible capabilities and error handling. Only presentation changes.

S4. “THESIS: The quiz app is a live competition desk, not a dashboard; it refuses repeated blue hero slabs, rainbow action cards, pill-badge noise, and emoji iconography.” (phase-one direction contract). Check: the five migrated screens contain no hero slab, no per-option rainbow, no emoji, no uppercase pill badge, no icon inside a colored square, no gradient and no resting shadow. Every color, spacing, radius and type value comes from `@/constants/design-system`.

S5. “Do spend the amber accent on live-round state only.” (design system). Check: the authoring screens and the profile tab are not live-round state, so the amber accent appears nowhere in them. The legacy “✨ Generar con IA” and “✨ Generar” controls lose the emoji and become quiet controls with a single icon.

S6. “Meaning never depends on color alone — every state is written out.” (design system). Check: the difficulty selector and the correct-answer selector announce the selected option and say which one is active in writing; an API failure is written text, never only a red block; the “Próximamente” copy of the profile keeps its meaning without a color.

S7. “Interactive targets must meet at least 44×44 pt on iOS and 48×48 dp on Android.” and “Interactive elements require accessible names and roles.” (product contract). Check: every migrated control keeps an accessible name and role and meets the minimum target size; no screen hardcodes a top inset (the legacy authoring screens use `paddingTop: 60` and the profile uses `paddingTop: 80`) and every screen reads the platform insets.

S8. “`legacyColors` … is a temporary compatibility surface for the screens that have not been migrated yet … it is deleted when the last screen migrates.” (design system). Check: this phase does not delete `legacyColors`; the auth screens, `themed-text.tsx` and `ui/collapsible.tsx` still consume it, so the frozen palette survives until phase five.

S9. “The authoring flow keeps its two steps and every rule it states today.” Check: create and edit keep the `quiz` and `questions` steps, the zod validation with its exact messages (“El nombre debe tener al menos 2 caracteres”, “La opción A es obligatoria”, “Seleccioná la respuesta correcta”), the “Continuar” action, the “Agregá al menos una pregunta” and “El quiz debe tener al menos una pregunta” guards, the per-question “Eliminar”, the “Tocá para editar” hint, the “Cancelar edición” action, the AI generation, the save, and the error `Alert`s.

S10. “The profile tab keeps its user name, its email, its upcoming-feature copy and its sign-out action.” Check: the profile still reads the user from the auth store, still shows the initial, the name, the email, the “Próximamente” card with the copy “Historial de partidas, estadísticas, configuración y más.”, and still signs the user out through the store action.

A1 — Assumption: the shared `QuestionForm` keeps its public props (`onAdd`, `onUpdate`, `initialData`) and its zod validation, so `create.tsx` and `edit/[id].tsx` keep working against it unchanged. Only the presentation of the form changes.

A2 — Assumption: the difficulty selector is the same quiet written control the library uses in phase three: three options, one of them selected, the selection announced with `accessibilityState={{ selected: true }}` and marked by a rule, never by a saturated fill.

A3 — Assumption: the correct-answer selector in the question form shows the four options as quiet written controls carrying their letter, and the selected one is marked by the focused edge plus the written sign. The legacy success-green fill is not reused, because green is a status color and a selection is not an outcome.

A4 — Assumption: the added-question list of the create and edit screens becomes rows on a `Surface`, each row carrying the position, the question text and its actions, separated by hairlines. The row that is being edited is marked in writing, not by a yellow block.

A5 — Assumption: the AI modal keeps its three views (form, generating, results), its sheet and detents, the topic validation “Ingresá un tema para generar preguntas”, the count stepper bounded to 1 and 20, the loading skeleton and the “Agregar N pregunta(s)” action. Only its presentation changes, and the emoji in its copy is removed.

A6 — Assumption: the save action stays disabled when the quiz has no question, and the legacy `Alert` guard stays as a defensive branch even though the disabled control makes it unreachable.

A7 — Assumption: the profile avatar is a raised `Surface` circle carrying the initial in the primary text tier, not a saturated filled circle, and the “Próximamente” card becomes a `Surface` without the legacy resting shadow.

A8 — Assumption: phase four continues the branch `feat/visual-foundation`, as the chain strategy chosen in phase one requires; no new branch is created.

## Tasks

T1 [pending] S1, S2 — inline — create this feature document, its Engram mirror and the visible task list before the first source write.

T2 [done] S3, S4, S6, S9, A1, A3 — delegated — migrated the shared question form: the five fields through the shared `TextField` with their zod messages intact, the correct-answer selector as four quiet written letter controls that announce the selection with `accessibilityState.selected` and mark it with the focused edge instead of the legacy green fill, the selection written out as “Correcta: X”, and the submit through `AppButton` in its `primary` and `secondary` variants; added a focused test; commit: `cf4452d`; evidence: RED 13 failing tests against the legacy implementation, GREEN 13 tests in 1 suite, a legacy-versus-migrated differential run that produced identical observable results, TypeScript with zero errors in the touched files and app lint with no warning in them.

T3 [done] S3, S4, S5, S6, S7, A5 — delegated — migrated the AI generation modal: the sheet painted with the token surface and a 16px radius, the topic field through `TextField`, the count stepper with accessible names, the difficulty selector as the quiet written control, the generate action as an `AppButton` with one icon and no emoji, the skeleton header without the emoji and the generated questions marking the correct option with the written sign “Correcta”; added a focused test; commit: `7eb7140`; evidence: RED 14 failing tests against the legacy implementation, GREEN 15 tests in 1 suite, the sheet-mechanics anchor test green in both states, TypeScript with zero errors in the touched files and app lint with only the pre-existing unused-variable warning.

T4 [pending] S3, S4, S5, S6, S7, S9, A2, A4, A5 — delegated — migrate the create and edit screens: the header through `ScreenHeader`, the fields through `TextField`, the difficulty selector as the quiet written control, the added questions on `Surface` rows, the AI action without emoji, the footer actions through `AppButton`; add focused tests.

T5 [done] S3, S4, S6, S7, S10, A7 — inline — migrated the profile tab: the header through `ScreenHeader` with the title “Perfil” and the user name as its subtitle, the identity block on a raised `Surface` with the initial in a square-cornered tile and the email beside it, the “Próximamente” card on a `Surface` without the legacy shadow, and the sign-out through `AppButton` in its `danger` variant; added a focused test; commit: `edd8db2`; evidence: RED 5 failing tests against the legacy implementation, GREEN 7 tests in 1 suite.

T6 [pending] S1, S3, S4, S8 — inline — run the seam checks, perform the visual verification in the browser, update `app/DESIGN.md` with the migrated-screen state, close the phase and reconcile this tracker.

## Slice boundaries

| Slice | Commits | Scope |
| --- | --- | --- |
| 1 | pending | Feature document, Engram mirror, task list. |
| 2 | `cf4452d` | Shared question form migrated to Mesa de ronda. |
| 3 | `7eb7140` | AI generation modal migrated to Mesa de ronda. |
| 4 | pending | Create and edit screens migrated to Mesa de ronda. |
| 5 | `edd8db2` | Profile tab migrated to Mesa de ronda. |
| 6 | pending | Seam verification, `DESIGN.md` update, phase close, tracker reconciliation. |

## Log

L1 — 2026-10-31: “continuemos con lo ultimo de engram”.

L2 — 2026-10-31: Scope decision. The user selected “Autoría + perfil (recomendado)”: the shared question form, the create screen, the edit screen, the AI generation modal and the profile tab. The auth screens, `themed-text.tsx` and `ui/collapsible.tsx` stay legacy for phase five, which is also where `legacyColors` and the `Colors` re-export of `@/constants/theme` are deleted.

L3 — 2026-10-31: Phase-three state confirmed from Engram and from the repository before this document was created: branch `feat/visual-foundation` at `5cf5981`, phase three closed, no pending task. The 130 modified `api/` files remain pre-existing end-of-line-only noise and stay unstaged.

## Resume notes for the next session

- The five screens of this phase carry no test file yet. Every unit adds its own focused tests; the shared question form, the two screens, the modal and the profile tab each get one.
- The authoring screens read the quiz name and the difficulty through `react-hook-form` with a zod resolver, and they validate through `createQuizSchema` and `createQuestionSchema`. The validation messages are part of the spec and must survive verbatim.
- The write units run one at a time when their edit surfaces sit under the same tree, as phase two recorded: the parallel units of this phase are the ones under `app/components/`, and the screens under `app/app/(app)/` run after them.
- Every project command runs through Windows `cmd.exe` from `E:\dev\quiz-app`. The Expo web dev server needs Node 22: run `C:\Users\PC\AppData\Roaming\fnm\node-versions\v22.20.0\installation\node.exe node_modules\expo\bin\cli start --web --port 8081` from `E:\dev\quiz-app\app`.
- The app cannot authenticate on the web platform: the root layout calls `hydrate(null, token)`, so a stored token alone leaves the app unauthenticated. A browser check needs a mock backend that answers `POST /api/v1/auth/login`, `GET /api/v1/quiz` and the quiz and question endpoints, and a real login through the legacy login screen.
- Baseline to expect, not to fix: 20 TypeScript errors in untouched test files, 1 lint warning, and a “Jest did not exit” notice.
- The repository has no git remote. Push, PR and merge remain the user's decisions.
