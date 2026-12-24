# Upgrade the app to Expo SDK 58

Branch: `chore/expo-sdk-58` (from `main` a9a4a1f). Workspace `app/` only; `api/` is not touched. Target: `expo@58.1.5` (RN 0.88.2, React 19.3.0).

## Specs

- S1. "upgradeemos a sdk 58 el proyecto" — `app/package.json` depends on `expo ~58.x` and every Expo-managed package is aligned to SDK 58 (`npx expo install expo@^58.0.0 --fix`).
- S2. The project stays healthy after the jump: `npx expo-doctor` reports no new failure, `npx tsc --noEmit` has no errors beyond the baseline, `jest` fails no suite and no test beyond the baseline (see Baseline).
- S3. Removed or changed config is cleaned up (`newArchEnabled` is gone from `app/app.json` in SDK 55) and no removed React Native API is used.
- S4. No behavior of the app changes: existing assertions are not weakened, deleted or skipped to get green.
- S5. "arreglalos" — the 13 `npx expo lint` errors (react-hooks/refs x10, react-hooks/set-state-in-effect x2, react-hooks/purity x1) are fixed in the code, NOT by relaxing, disabling or downgrading any rule and without eslint-disable comments; `npx expo lint` reports 0 errors, and each refactor keeps the screen behavior (existing tests stay green, a test is added where the changed behavior had none).

## Baseline (main a9a4a1f, before the upgrade)

- `tsc --noEmit`: 20 errors, all in test files: `hooks/__tests__/use-quiz.test.ts` (5), `lib/__tests__/axios.test.ts` (4), `services/__tests__/auth.service.test.ts` (1), `services/__tests__/quiz.service.test.ts` (8), `services/__tests__/room.service.test.ts` (1), `stores/__tests__/room.store.test.ts` (1). Full list kept outside the repo in `/tmp/sdk58-baseline/tsc.txt`.
- `jest`: 58 suites and 625 tests pass. A first cold run showed 4 suites failing to load (reanimated import at `jest.setup.ts:3-4`, 555 tests); it did not reproduce on the second run, so the reanimated load is treated as flaky, not as the baseline.

## Tasks

- T1 [done] S2 — inline — record the exact baseline (tsc error list, jest totals) so it can be diffed after the jump; commit: see git log (docs(odd): record the SDK 58 baseline)
- T2 [done] S1, S3 — inline — bump dependencies with expo install expo@^58.0.0 --fix, align react-test-renderer, drop newArchEnabled; jest resolver + worklets mock; jest 58 suites / 625 tests green; commit: see git log (chore(app): upgrade to Expo SDK 58)
- T3 [done] S2, S4 — worker, verified inline — tsc back to the baseline set (20 errors, 0 new, 0 gone); jest 58 suites / 625 tests; commit: see git log (fix(app): restore React types under pnpm and adapt call sites to SDK 58 types)
- T4 [partial] S2 — inline — expo-doctor 20/20 (after dropping android.edgeToEdgeEnabled, commit 69f7827); android bundle via expo export --platform android exits 0 (Hermes .hbc 6.3MB); no SDK 54 mention in tracked docs. OPEN: expo lint has 13 errors from new react-hooks rules (L6), waiting for a user decision; commit: see git log

- T5 [ ] S5, S4 — 2 writers in parallel with disjoint surfaces — (a) `components/ai-generate-modal.tsx` (refs x10: lines 357, 358 x6, 391, 393 x2); (b) `app/(app)/game/play.tsx:118` (purity), `app/(app)/game/practice/[quizId].tsx:93` and `components/question-form-sheet.tsx:77` (set-state-in-effect); commit: —

## Risks (explorer map, see Log L2)

1. gesture-handler 2.28 → ~3.3 (root wrapper, two sheets, jest hook).
2. `react-native-worklets 0.5.1` is pinned exactly; SDK 58 bundles 0.13.x.
3. expo-router rewrote its navigation core; 5 files import `@react-navigation/*` directly.
4. Test toolchain: jest-expo 54→58, RNTL 13 vs RN 0.88, exact `react-test-renderer 19.1.0`.
5. Expo Go: the store builds already run SDK 58 (iOS 58.0.5 on Oct 22, Android 58.0.7 on Dec 11 2026, corrected on Dec 23; the Oct guide said it was still coming). The store Expo Go moves to SDK 59 in early January 2027, after which it stops opening SDK 58 projects (Android: older builds at expo.dev/go; iOS device: eas go). Custom schemes such as com.arnoldolanda.quizzapp:// are NOT registered by Expo Go, so the email deep link needs a development build. app/android is generated and git-ignored.
6. SDK 59 is already on npm `next`; out of scope.

## Log

- L1 (user, verbatim): "mergeemos la rama de profile-avatar y luego upgradeemos a sdk 58 el proyecto"
- L2 (evidence): `feat/profile-avatar` was already merged into `main` (merge 2fd538a, `git merge-base --is-ancestor` true), nothing to merge. Explorer map: no hits for removed APIs (`InteractionManager`, `Modal animated`, RN `StatusBar` props, `ImageBackground`, `unstable-native-tabs`, `withLayoutContext`); `web.output` is already explicit `"static"` at `app/app.json:26`; `app/android` ignored by git, no `app/ios`.
- L3 (evidence): expo install --fix also moved TypeScript 5.9 -> 6.0.3, jest 29 -> 30, @types/jest 30, eslint-config-expo ~58. Kept @testing-library/react-native 13 (v14 needs test-renderer and async render; only expo-router/testing-library asks for it, unused). jest: 58 suites / 625 tests pass, same as baseline.
- L4 (evidence): 17 new tsc errors: tabs/_layout.tsx tabBarIcon params implicit any (7), expo-image Image not a JSX component (profile.tsx, profile-tab-icon.tsx, TS2607+TS2786, 4), GestureHandlerRootView has no children (app/_layout.tsx:62), haptic-tab.tsx ev implicit any, icon-symbol.tsx SF symbols (2), quizzes.tsx:121 no overload, profile.test.tsx:95 StyleSheet.flatten unknown. Trace: from expo-image build/Image.d.ts, module react resolves to react@19.3.0/index.js (the JS file) instead of @types/react; Image extends React.PureComponent is then untyped. REFUTED as cause (error count unchanged at 37): removing the jsx react-native override, TypeScript 5.9 instead of 6, allowJs false, customConditions empty. @types/react has a single copy (19.3.4) and every lib resolves it.
- L5 (root cause of the 17 tsc errors): pnpm links react but not @types/react into expo-image's store directory, so its import of react falls back to react/index.js (untyped with allowJs) and every React.* type is lost. Fix: app/types/react-resolution.d.ts declares module react as the single installed @types/react. A tsconfig paths mapping was tried and rejected: jest-expo copies paths into moduleNameMapper and 22 suites failed to load. If public-hoist-pattern[]=@types/react is added later (needs an install), delete the ambient file. Call-site fixes that were real API changes: RefreshControl.onRefresh (void or promise), tabBarIcon color is ColorValue, SymbolViewProps name can be an object, StyleProp in the profile test helper. Risk: the quizzes.tsx pull-to-refresh now awaits refetch; no test covers it.
- L6 (lint, not a regression of the code): expo lint reports 13 errors: react-hooks/refs x10, set-state-in-effect x2, purity x1, in ai-generate-modal.tsx, question-form-sheet.tsx, game/play.tsx and game/practice/[quizId].tsx. Those 4 files are byte-identical to main. Cause: eslint-config-expo 10 -> 58 moved eslint-plugin-react-hooks 5.2.0 -> 7.1.1 (React Compiler aligned rules). Not fixed and rules not relaxed: it needs a user decision. Whether main linted clean was not run (old node_modules are gone).
- L7 (notes): app/pnpm-lock.yaml is a tracked stale lockfile (still says expo 54, RN 0.81.5); pnpm uses the root lockfile. app/android is a generated, git-ignored build from SDK 54 and must be regenerated (expo prebuild --clean) before a native build. Expo Go (store) supports SDK 58 today, but only until early January 2027 and it cannot test the email deep link scheme. RNTL stays on 13: expo-router asks for >=14 only for expo-router/testing-library, which the app does not use (peer warning remains). SDK 59 is already on npm next.
- L8 (verification and review): independent verifier (gentle-ai-verify): S1 pass, S2 pass (tsc 20 errors, jest 58 suites / 625 tests), S3 pass, S4 pass; expo install --check and expo-doctor were unverifiable in its sandbox (no network) and were run by the parent instead (doctor 20/20). Its gap: onRefresh had no test, closed by 53474dc, mutation-checked (passes with the original onRefresh={refetch}, fails when refetch is never called). Native review: the full range main..HEAD is NOT reviewable natively (lens_context_budget_exceeded, the regenerated pnpm-lock.yaml alone is ~4800 lines), so the bump commit fbcbacb has no native review, only the verifier. The small candidate 69f7827..HEAD (type fixes, ambient react module, new test) was reviewed natively with lenses risk and reliability and closed APPROVED. A first start of that review timed out in checkout-index while the verifier loaded the machine; one retry after the load was gone succeeded. Non-blocking advisories: R3-ambient-react-module (nothing guards the ambient file; if hoisting changes the 17 errors return silently; consider a CI typecheck) and R3-tab-icon-color-fallback (a non-string tab color silently falls back to the default icon color; unreachable today, no test).
- L9 (user, verbatim, after being shown the 13 lint errors and the options fix them with tests or relax the rules to warn): "arreglalos"
