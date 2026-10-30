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

A8 — Assumption: the shared `AnswerOption` primitive gains an optional `readOnly` prop. A read-only screen reuses the option language without advertising a button the player cannot press, and the option stops offering an `onPress`. The prop is additive: every existing consumer keeps its current behavior.

## Tasks

T1 [done] S1, S2 — inline — created this feature document, its Engram mirror and the visible task list before the first source write; commit: `2434248`.

T2 [done] S2, S3, S4, S5, S6, S7, A1, A2 — delegated — migrated the library tab: no hero slab, the header through `ScreenHeader`, the quiz rows through the shared `QuizRow`, the difficulty filter as a quiet written control, the action menu as a raised `Surface` without a resting shadow, the empty state through `EmptyState` and the create action through `AppButton`; added focused tests; commit: `b8babcf`; evidence: RED 14 failing tests against the legacy implementation, GREEN 16 tests in 1 suite, the full app suite at 31 suites / 308 tests, TypeScript with exactly the 20 pre-existing errors and zero in the touched files, app lint exit 0 with one pre-existing warning. The parent verified the unit and reviewed the diff.

T3 [done] S2, S3, S4, S6, S7, A5, A8 — inline — migrated the quiz detail screen: the header through `ScreenHeader`, the difficulty through `DifficultyTag`, the questions through `Surface`, the options through the read-only `AnswerOption` naming the correct one in text, and the empty case through `EmptyState`; added focused tests and the read-only coverage of the shared primitive; commit: `f6db1a5`; evidence: RED 7 failing tests against the legacy implementation, GREEN 25 tests in 2 suites, the full app suite at 32 suites / 322 tests, TypeScript with exactly the 20 pre-existing errors and zero in the touched files, app lint exit 0 with one pre-existing warning.

T4 [done] S2, S3, S4, S5, S6, S7, A3, A4 — delegated — migrated the solo practice round: the rainbow options replaced by the shared `AnswerOption`, the position carried by `RondaRail` with no time limit, the written outcomes and the correct answer named with its text, the results through `ScreenHeader`, `DifficultyTag` and the shared figure pattern, the review list naming both answers with their text, and the footer actions through `AppButton`; added focused tests; commit: `9e0d2b8`; evidence: RED 10 failing tests against the legacy implementation, GREEN 15 tests in 1 suite, the full app suite at 33 suites / 337 tests, TypeScript with exactly the 20 pre-existing errors and zero in the touched files, app lint exit 0 with one pre-existing warning. The parent verified the unit and reviewed the diff.

T5 [done] S1, S3, S4, S8 — inline — ran the seam checks (full Jest suite, app lint, TypeScript), performed the visual verification in the browser, updated `app/DESIGN.md` with the migrated-screen state and closed the phase; commit: `654c2d7`; evidence: the full app suite at 33 suites / 337 tests, TypeScript with exactly the 20 pre-existing errors and zero in the touched files, app lint exit 0 with one pre-existing warning, and a browser walk of the three migrated screens at 390×844 against a throwaway mock backend.

## Slice boundaries

| Slice | Commits | Scope |
| --- | --- | --- |
| 1 | `2434248` | Feature document, Engram mirror, task list. |
| 2 | `b8babcf` | Library tab migrated to Mesa de ronda. |
| 3 | `f6db1a5` | Quiz detail screen migrated to Mesa de ronda; read-only `AnswerOption`. |
| 4 | `9e0d2b8` | Solo practice round migrated to Mesa de ronda. |
| 5 | `654c2d7` | Seam verification, `DESIGN.md` update, phase close. |

## Log

L1 — 2026-10-30: “continuemos desde lo ultimo en engram”.

L2 — 2026-10-30: Scope decision. The user selected “Biblioteca + detalle + práctica (recomendado)”: the library tab, the quiz detail screen and the solo practice round. The authoring flows, the profile tab and the auth screens stay legacy for phase four, which is also where `legacyColors` is deleted.

L3 — 2026-10-30: Phase-two state confirmed from Engram before this document was created: branch `feat/visual-foundation` at `229a74d`, phase two closed, seam checks green at 30 suites and 292 tests, no pending task. The 130 modified `api/` files remain pre-existing end-of-line-only noise and stay unstaged.

L4 — 2026-10-30: The library unit (T2) was written by a delegated writer and verified by the parent. Three deviations from the brief, all accepted: the navigation uses `router.push` instead of the `Link asChild` pattern, with identical destinations; the per-quiz action menu is an inline raised `Surface` panel under the row instead of an absolutely positioned overlay, which removes the legacy `zIndex`/shadow stack while keeping both actions and the confirm-then-delete behavior; and the empty-library copy names the real control, `Tocá "Crear quiz" para crear tu primer quiz.`, because the floating "+" circle no longer exists. The empty state keeps its own create control with the distinct accessible name "Crear mi primer quiz", while the header action stays "Crear quiz".

L5 — 2026-10-30: The active difficulty filter is a quiet written control: the weight and color change, a 2px rule marks it, and it is announced with `accessibilityState={{ selected: true }}`. The amber accent stays out of the library, as S5 requires.

L6 — 2026-10-30: The quiz detail screen (T3) is a read-only view of the answer key, so its options are not buttons. The shared `AnswerOption` primitive gained an optional `readOnly` prop that renders the same option language as static content and stops requiring an `onPress`. The prop is additive and no existing consumer changed behavior. The correct option is marked with the shared written sign "Correcta", and the legacy "✓" symbol is gone.

L7 — 2026-10-30: The solo practice unit (T4) was written by a delegated writer and verified by the parent. One behavior change was found and accepted, because the legacy code made it impossible to keep: the legacy effect set the phase to `loading` whenever the quiz had no questions, so the "No hay preguntas" empty state could never render and the player saw an endless spinner. The migrated screen renders that empty state, with the copy and the "Volver al inicio" action that already existed in the legacy file. Every other behavior is preserved: the four phases, the 1800 ms automatic advance, the "Siguiente" action, the exit action, the restart, the results figures and the data sources.

L8 — 2026-10-30: In the practice review, both answers are now written with the option text and keep the letter next to them, for example "Tu respuesta: B — Berlin" and "Correcta: C — Roma". The legacy wrote only the bare letter, and only for the wrong answers. This is the one place where the visible copy of the practice screen grew, and it is the change S6 and A4 ask for: the meaning no longer depends on a letter the reader has to look up.

L9 — 2026-10-30: The visual check walked the three migrated screens in a real browser at 390×844 against a throwaway mock backend, and the temporary web fallback for `expo-secure-store` that the check needed; both were deleted right after the check, and neither belongs to the repository. What it confirmed: the library leads with the compact title, the real count and the create action, the filters read as written text with the active one underlined, the quiz rows are separated by hairlines and the per-quiz actions sit in a raised panel without a shadow; the quiz detail announces the difficulty as a status tile and marks the correct option with the written sign "Correcta" and no symbol; the practice round reads the position and "Sin limite" in one line, keeps the four options identical until the answer, writes "Incorrecto" with "La respuesta correcta era: Seis", and closes with the figures of the round and the review naming both answers with their text.

L10 — 2026-10-30: The seam checks for the phase hold: the full app suite is green at 33 suites and 337 tests, TypeScript reports exactly the 20 pre-existing errors in untouched test files, and app lint exits 0 with one pre-existing warning. The `Jest did not exit` notice is pre-existing.

L11 — 2026-10-30: Phase three closed. All five tasks are done, every check is green, and the branch carries four work-unit commits for this phase on top of the phase-two close. The next phase is the authoring flows, the profile tab and the auth screens, which is also where `legacyColors` is deleted. That phase needs its own feature document rather than reopening this one.
