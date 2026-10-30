# Home + Partida vertical slice — Mesa de ronda

Repository-relative locator: `odd/tasks/home-partida-slice.md`

Objective: migrate the first vertical slice of the app — Home, the room lobby, the live round, and the final results — from the frozen legacy palette to the shipped "Mesa de ronda" system, mounting the primitives delivered in phase one without changing behavior.

Branch: `feat/visual-foundation` (carried from phase one) · Delivery strategy: `chain_strategy=feature-branch-chain` · Test runner: Windows `cmd.exe` from `E:\dev\quiz-app` using `pnpm --filter app exec jest --runInBand <path>`, `pnpm --filter app lint`, and `pnpm --filter app exec tsc --noEmit`.

Direction contract: `app/.impeccable/surfaces/app-app-layout-tsx.md` · Design system: `app/DESIGN.md` · Tokens: `app/constants/design-system.ts` · Product truth: `app/PRODUCT.md`.

## Specs

S1. “bien lo dejamos, vamos con la fase 2”. Check: phase two delivers the Home + Partida vertical slice the phase-one tracker announced, and the phase-one foundation is left in place — in particular the root `SafeAreaProvider` added in commit `6308953` stays.

S2. “A — Home + partida en vivo (recomendado)”. Check: exactly four screens are migrated in this phase — `app/app/(app)/(tabs)/index.tsx` (Home), `app/app/(app)/room/lobby.tsx` (lobby), `app/app/(app)/game/play.tsx` (live round), `app/app/(app)/game/results.tsx` (results). Solo practice, the quizzes library, quiz detail, and the authoring flows are not touched in this phase.

S3. “Quitarla (recomendado)”. Check: the Home statistics row (`StatChip` with hardcoded `0` for partidas, racha and XP) is removed from the screen, because no endpoint returns those values and the product contract forbids showing invented progress.

S4. “Existing feature screens remain behaviorally and visually unchanged until migrated in later phases.” (phase-one direction contract). Check: the four migrated screens keep their routes, navigation destinations, socket events, store selectors, API calls, data shapes, user-visible capabilities, and error handling. Only presentation changes. Screens outside the scope of S2 keep their current appearance.

S5. “Screen migration order follows the accepted proposal: Home and Partida first, then Library and Lobby, then Results and authoring flows.” (phase-one direction contract). Check: the four screens of S2 are migrated together in this phase; the remaining screens of the original order stay legacy and are migrated in a later phase.

S6. “THESIS: The quiz app is a live competition desk, not a dashboard; it refuses repeated blue hero slabs, rainbow action cards, pill-badge noise, and emoji iconography.” (phase-one direction contract). Check: the four migrated screens contain no hero slab, no per-option rainbow, no emoji, no uppercase pill badge, no icon inside a colored square, no gradient, and no resting shadow. Every color, spacing, radius, and type value comes from `@/constants/design-system`.

S7. “Do spend the amber accent on live-round state only.” and “Do read safe areas from the platform insets.” (design system). Check: the amber accent appears only on live-round state — the round rail, the selected answer, the active tab, the player's own live row — and no screen hardcodes a top inset.

S8. “Meaning never depends on color alone — every state is written out.” (design system). Check: every answer state, timer urgency, and outcome carries a written sign ("Correcta", "Incorrecta", "Últimos"), never color alone.

S9. “Interactive targets must meet at least 44×44 pt on iOS and 48×48 dp on Android.” and “Interactive elements require accessible names and roles.” (product contract). Check: every migrated control keeps an accessible name and role, meets the minimum target size, and respects the platform safe-area insets.

A1 — Assumption: Home keeps its four entry points — join with a code, create a room, practice solo, and open the quizzes library. Only the invented statistics row is removed, per S3.

A2 — Assumption: the user chose the option that pulls the lobby and the results into this phase, ahead of the phase-one proposal order. The screen order inside the phase is therefore Home → lobby → live round → results, and the phase-one order still holds for everything else.

A3 — Assumption: the eight-character validation failure for the room code is reported inline under the field through the `TextField` error slot, which already renders with an alert role, and it follows an attempt: the "Unirse" action is enabled as soon as the code is not empty, pressing it with fewer than eight characters shows the inline message without calling the service, and the helper counter carries the progress meanwhile. Server and network failures keep the existing `Alert.alert` behavior, so no error path is lost.

A4 — Assumption: the Home screen title stays "Home", the label the tab bar already shows. No product name or wordmark is invented, because the product contract keeps both open.

A5 — Assumption: the root `SafeAreaProvider` stays as phase one shipped it, and the four migrated screens read insets from it instead of a hardcoded padding value.

A6 — Assumption: `ActionCard` and `StatChip` are shipped phase-one components that no other screen uses; once Home stops consuming them they are deleted rather than migrated, because neither is part of the documented design system in `app/DESIGN.md`.

## Tasks

T1 [done] S1, S2, S3 — inline — created this feature document, its Engram mirror, and the visible task list before the first source write; commit: `9cfc99e`.

T2 [done] S4, S6 — inline — migrated `app/components/ui/quiz-picker-modal.tsx` to the semantic tokens so the shared modal no longer renders the legacy palette; the local difficulty chip became the shared `DifficultyTag`, the local quiz card became the shared `QuizRow`, the icon-bubble empty state became the shared `EmptyState`, and the uppercase pill CTA became the shared `AppButton`; commit: `50e935b`; evidence: TypeScript reports exactly the 20 pre-existing errors in untouched test files and app lint exits 0 with only the two pre-existing warnings.

T3 [done] S1, S2, S3, S4, S6, S7, S8, S9, A1, A3, A4, A5 — delegated — migrated Home to the Mesa de ronda system: no hero slab, the statistics row removed, the room code entered through the labelled `TextField`, the primary "Unirse" action through `AppButton`, and the secondary actions through `AppButton` instead of a card grid; added focused tests; commits: token `a6e12c6` (letter spacing), screen and tests `5e8b72f`; evidence: RED 9 failing tests against the previous implementation, GREEN 16 tests in 1 suite, TypeScript with exactly the 20 pre-existing errors and zero in the new files, app lint exit 0 with the two pre-existing warnings.

T3b [done] S4, S6 — inline — deleted the now-unused `ActionCard` and `StatChip` components, which no other screen consumed and which the documented design system never described; commit: `386beb1`.

T4 [done] S1, S2, S4, S6, S7, S9, A5 — delegated — migrated the room lobby: no hero slab, the room code shown as the dominant readout, the player list and the selected quiz through `Surface` and `DifficultyTag`, the waiting state through `EmptyState`, and the host actions through `AppButton`; added focused tests; commit: `140211c`; evidence: 16 tests in 1 suite green, TypeScript with exactly the 20 pre-existing errors and zero in the new files, app lint exit 0 with the two pre-existing warnings. The unit was written by the delegated writer and verified and finished by the parent after the drive outage described in L10.

T5 [done] S1, S2, S4, S6, S7, S8, S9, A5 — delegated — migrated the live round: the custom timer bar replaced by `RondaRail`, the colored options replaced by `AnswerOption` with written state signs, the emoji feedback replaced by written outcomes, and the leaderboard rows restyled without medals; added focused tests; commit: `9e5ce99`; evidence: RED 13 failing tests against the previous implementation, GREEN 18 tests in 1 suite, TypeScript with exactly the 20 pre-existing errors and zero in the touched files, app lint exit 0 with the two pre-existing warnings. The parent verified the unit and reviewed the diff.

T6 [done] S1, S2, S4, S6, S7, S8, S9, A5 — delegated — migrated the final results: no crown emoji, the winner and the player's own result through the display type scale, the ranking rows through the shared leaderboard pattern, and the footer action through `AppButton`; added focused tests; commit: `0ea856b`; evidence: RED 8 failing tests against the previous implementation, GREEN 9 tests in 1 suite, the full app suite at 30 suites / 292 tests green, TypeScript with exactly the 20 pre-existing errors and zero in the touched files, app lint exit 0 with the two pre-existing warnings. The parent verified the unit and reviewed the diff.

T7 [done] S1, S4, S5, S6 — inline — ran the seam checks (full Jest suite, app lint, TypeScript), performed the visual structural verification in the browser, updated `app/DESIGN.md` with the migrated-screen state, and closed the phase; commit: `a53fc4d`. The removal of the dead `ActionCard` and `StatChip` components already happened in T3b (`386beb1`), so this unit only closed the phase.

## Slice boundaries

| Slice | Commits | Scope |
| --- | --- | --- |
| 1 | `9cfc99e` | Feature document, Engram mirror, task list. |
| 2 | `50e935b` | Shared modal migrated to the semantic tokens. |
| 3 | `a6e12c6`, `5e8b72f`, `386beb1` | Home migrated to Mesa de ronda; letter spacing token; dead legacy components removed. |
| 4 | `140211c` | Lobby migrated to Mesa de ronda. |
| 5 | `9e5ce99` | Live round migrated to Mesa de ronda. |
| 6 | `0ea856b` | Results migrated to Mesa de ronda. |
| 7 | `a53fc4d` | Seam verification, `DESIGN.md` update, phase close. |

## Log

L1 — 2026-10-29: “bien lo dejamos, vamos con la fase 2”.

L2 — 2026-10-29: Scope decision. The user selected “A — Home + partida en vivo (recomendado)”: Home, lobby, live round, and results. Solo practice and the quizzes library stay legacy for a later phase.

L3 — 2026-10-29: Home statistics decision. The user selected “Quitarla (recomendado)”: the row of `StatChip` values `0` for partidas, racha and XP leaves the Home screen. No endpoint returns those values, so the row was invented progress that the product contract forbids.

L4 — 2026-10-29: Safe-area decision carried from the same session. The root `SafeAreaProvider` stays as phase one shipped it, even though `expo-router` already mounts one of its own; the four migrated screens read insets from it instead of a hardcoded top padding.

L5 — 2026-10-29: The tracker of phase one was reconciled before this document was created: `odd/tasks/visual-foundation.md` had been left at `L20` with T4's commit reference and slice 4 pending, while the Engram mirror already carried the close. Commit `9430d88` fixed the repository copy.

L6 — 2026-10-29: The Home worker reported a contradiction in its own instructions: the "Unirse" action was required to be disabled until the code had eight characters, while the eight-character message had to be reported inline. A disabled action cannot deliver a press, so the worker resolved it by showing the message live while typing, which alarms before any attempt and contradicts the helper counter. The parent corrected the rule: the action is enabled as soon as the code is not empty, the inline message follows the press, and the counter carries the progress before it. The writer updated the screen and its tests accordingly.

L7 — 2026-10-29: The Home writer reused the `spacing.xs` token as a letter-spacing value, because the token module had no tracking scale. The parent added `letterSpacings` to `app/constants/design-system.ts`, with a single `code` value for the room code readout, and the writer switched to it.

L8 — 2026-10-29: The runtime rejects parallel writers whose allowed edit surfaces sit under the same `app/app/(app)/` tree, even when the files are disjoint. The three remaining units therefore run one at a time instead of concurrently. The scope, the commit plan, and the review surface are unchanged.

L9 — 2026-10-29: The user asked to pause for a review after the lobby unit is done, before the live round and the results units start. The remaining two units stay queued until the user approves the lobby.

L10 — 2026-10-29: The WSL to Windows bridge failed mid-unit: every drvfs mount returned `Input/output error (os error 5)` and the interop binaries became unreachable, so the lobby writer was cancelled with its work half written. The repository itself was intact at `386beb1`; the partial work was limited to `app/app/(app)/room/lobby.tsx` and a new `app/app/(app)/room/__tests__/lobby.test.tsx`, both uncommitted. The drive was restored by remounting `drvfs`, and the unit was verified and finished by the parent instead of being relaunched.

L11 — 2026-10-29: Parent review of the lobby unit found one design violation and no behaviour loss. The waiting state wrapped the shared `EmptyState` inside a `Surface`, which nests containers; the design system forbids nested cards, so the parent unwrapped it and kept the screen margins through the `EmptyState` style slot. The guest leave action was shortened from "Salir de la sala" to "Salir" by the writer; the meaning is unchanged and the label is unambiguous in the footer, so it was kept.

L12 — 2026-10-30: “continuemos desde lo ultimo de engram”. The user resumed the phase from the Engram state, which approves the lobby review that L9 made the gate for the live round and the results units.

L13 — 2026-10-30: The live-round unit renders the option list during the `answer-feedback` phase, which the legacy screen did not render. The parent authorized it in the unit brief because the feedback copy already states the correct answer, so no information is exposed that was not already on screen, and it is the only way the written signs “Correcta” and “Incorrecta” of the shared `AnswerOption` become visible. The unit also wraps the round content in a `ScrollView` so four options and the question fit on a small screen; no route, event or data behaviour changed.

L14 — 2026-10-30: The visual check ran in a real browser at 390×844 against a throwaway mock backend that served the endpoints and the socket events the four migrated screens need. The whole round was walked in the browser — Home, lobby, live round, results — and the question phase, the feedback phase and the results were captured. What it confirmed: the round rail reads the position and the clock in one line and writes "Últimos" when the time runs low; the four options are identical until there is an outcome, and the outcome arrives as the written signs "Correcta" and "Incorrecta"; the feedback reads "Incorrecto" and "La respuesta correcta era: A" with no symbol carrying the meaning; the results announce the winner in writing at the display scale and mark the player's own row with the accent zone. The mock backend and the temporary shim were deleted after the check; neither belongs to the repository.

L15 — 2026-10-30: Finding, pre-existing and outside this phase: the app cannot authenticate on the web platform. `expo-secure-store` 56 ships an empty web implementation, so `tokenStorage.getItemAsync` throws and the root layout never becomes authenticated. The visual check therefore used a temporary localStorage shim behind a metro resolver alias, and the shim and the alias were removed right after the check. A web-compatible token storage is a candidate for a later phase.

L16 — 2026-10-30: The seam checks for the phase hold: the full app suite is green at 30 suites and 292 tests, TypeScript reports exactly the 20 pre-existing errors in untouched test files, and app lint exits 0 with the two pre-existing warnings. The `Jest did not exit` notice is pre-existing and reproduces without the new suites.
