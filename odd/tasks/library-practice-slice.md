# Biblioteca + detalle + práctica — Mesa de ronda

Repository-relative locator: `odd/tasks/library-practice-slice.md`

Objective: migrate the second vertical slice of the app — the quizzes library, the quiz detail screen and the solo practice round — from the frozen legacy palette to the shipped "Mesa de ronda" system, mounting the primitives delivered in phase one without changing behavior.

Branch: `feat/visual-foundation` (carried from phases one and two) · Delivery strategy: `chain_strategy=feature-branch-chain` · Test runner: Windows `cmd.exe` from `E:\dev\quiz-app` using `pnpm --filter app exec jest --runInBand <path>`, `pnpm --filter app lint`, and `pnpm --filter app exec tsc --noEmit`.

Direction contract: `app/.impeccable/surfaces/app-app-layout-tsx.md` · Design system: `app/DESIGN.md` · Tokens: `app/constants/design-system.ts` · Product truth: `app/PRODUCT.md` · Previous phase: `odd/tasks/home-partida-slice.md` (closed at `229a74d`).

## Specs

S1. “continuemos desde lo ultimo en engram”. Check: phase three continues the “Mesa de ronda” migration from the closed phase-two state on branch `feat/visual-foundation` at `229a74d`, without reopening `odd/tasks/home-partida-slice.md` and without repeating any phase-two task.

S2. “Biblioteca + detalle + práctica (recomendado)”. Check: exactly three screens are migrated in this phase — `app/app/(app)/(tabs)/quizzes.tsx` (library), `app/app/(app)/quiz/[id].tsx` (quiz detail) and `app/app/(app)/game/practice/[quizId].tsx` (solo practice). The authoring flows, the profile tab and the auth screens are not touched in this phase.

S3. “Existing feature screens remain behaviorally and visually unchanged until migrated in later phases.” (phase-one direction contract). Check: the three migrated screens keep their routes, navigation destinations, API calls, store selectors, data shapes, user-visible capabilities and error handling. Only presentation changes.

S4. “THESIS: The quiz app is a live competition desk, not a dashboard; it refuses repeated blue hero slabs, rainbow action cards, pill-badge noise, and emoji iconography.” (phase-one direction contract). Check: the three migrated screens contain no hero slab, no per-option rainbow, no emoji, no uppercase pill badge, no icon inside a colored square, no gradient and no resting shadow. Every color, spacing, radius and type value comes from `@/constants/design-system`.

S5. “Do spend the amber accent on live-round state only.” (design system). Check: amber appears only on round state — the solo practice selection and its round rail — and never on the library filters, the quiz rows or the detail header.

S6. “Meaning never depends on color alone — every state is written out.” (design system). Check: the practice outcome writes “Correcta” and “Incorrecta” and names the correct answer; the quiz detail names the correct option in text; the library states which filter is active and whether the library is empty.

S7. “Interactive targets must meet at least 44×44 pt on iOS and 48×48 dp on Android.” and “Interactive elements require accessible names and roles.” (product contract). Check: every migrated control keeps an accessible name and role and meets the minimum target size; no screen hardcodes a top inset and every screen reads the platform insets.

S8. “`legacyColors` … is a temporary compatibility surface for the screens that have not been migrated yet … it is deleted when the last screen migrates.” (design system). Check: this phase does not delete `legacyColors`; the authoring flows, the profile tab and the auth screens still consume it, so the frozen palette survives until phase four.

A1 — Assumption: the library keeps its filter set (“Todos”, “Fácil”, “Media”, “Difícil”), the per-quiz action menu (“Editar”, “Eliminar”), the pull-to-refresh and the delete confirmation dialog. Only their presentation changes.

A2 — Assumption: the library header keeps the title “Mis quizzes” and the count line, and the create action stays one control in the header, rendered through the shared primitives instead of a floating colored circle.

A3 — Assumption: the solo practice screen keeps its four phases (loading, playing, feedback, results), the 1.8 second automatic advance, the “Siguiente” action and the review list. Only presentation changes.

A4 — Assumption: in the practice review, the correct answer and the player's own answer are written with the option text and keep the letter next to it, because the question is already loaded on that screen and the bare letter does not carry the meaning alone.

A5 — Assumption: the quiz detail screen stays a read-only view of every question with its four options and the correct one marked. It gains no action.

A6 — Assumption: phase three continues the branch `feat/visual-foundation`, as the chain strategy chosen in phase one requires; no new branch is created.

A7 — Assumption: the root `SafeAreaProvider` added in phase one stays, and the three migrated screens read the insets from it instead of a hardcoded padding.

## Tasks

T1 [ ] S1, S2 — inline — created this feature document, its Engram mirror and the visible task list before the first source write; commit: pending.

T2 [ ] S2, S3, S4, S5, S6, S7, A1, A2 — delegated — migrated the library tab: no hero slab, the header through `ScreenHeader`, the quiz rows through the shared `QuizRow`, the difficulty filter as a quiet written control, the action menu as a raised `Surface` without a resting shadow, the empty state through `EmptyState` and the create action through `AppButton`; added focused tests; commit: pending.

T3 [ ] S2, S3, S4, S6, S7, A5 — inline — migrated the quiz detail screen: the header through `ScreenHeader` and `DifficultyTag`, the questions as separated rows through `Surface`, the options through `AnswerOption` naming the correct one in text, and the empty case through `EmptyState`; added focused tests; commit: pending.

T4 [ ] S2, S3, S4, S5, S6, S7, A3, A4 — delegated — migrated the solo practice screen: `RondaRail` for the position, `AnswerOption` for the four options with the rainbow removed, the written outcomes, the review list with the written answers and the actions through `AppButton`; added focused tests; commit: pending.

T5 [ ] S1, S3, S4, S8 — inline — ran the seam checks (full Jest suite, app lint, TypeScript), performed the visual verification in the browser, updated `app/DESIGN.md` with the migrated-screen state and closed the phase; commit: pending.

## Slice boundaries

| Slice | Commits | Scope |
| --- | --- | --- |
| 1 | pending | Feature document, Engram mirror, task list. |
| 2 | pending | Library tab migrated to Mesa de ronda. |
| 3 | pending | Quiz detail screen migrated to Mesa de ronda. |
| 4 | pending | Solo practice migrated to Mesa de ronda. |
| 5 | pending | Seam verification, `DESIGN.md` update, phase close. |

## Log

L1 — 2026-10-30: “continuemos desde lo ultimo en engram”.

L2 — 2026-10-30: Scope decision. The user selected “Biblioteca + detalle + práctica (recomendado)”: the library tab, the quiz detail screen and the solo practice round. The authoring flows, the profile tab and the auth screens stay legacy for phase four, which is also where `legacyColors` is deleted.

L3 — 2026-10-30: Phase-two state confirmed from Engram before this document was created: branch `feat/visual-foundation` at `229a74d`, phase two closed, seam checks green at 30 suites and 292 tests, no pending task. The 130 modified `api/` files remain pre-existing end-of-line-only noise and stay unstaged.
