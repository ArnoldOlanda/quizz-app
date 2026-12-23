# Upgrade the app to Expo SDK 58

Branch: `chore/expo-sdk-58` (from `main` a9a4a1f). Workspace `app/` only; `api/` is not touched. Target: `expo@58.1.5` (RN 0.88.2, React 19.3.0).

## Specs

- S1. "upgradeemos a sdk 58 el proyecto" — `app/package.json` depends on `expo ~58.x` and every Expo-managed package is aligned to SDK 58 (`npx expo install expo@^58.0.0 --fix`).
- S2. The project stays healthy after the jump: `npx expo-doctor` reports no new failure, `npx tsc --noEmit` has no errors beyond the baseline, `jest` fails no suite and no test beyond the baseline (see Baseline).
- S3. Removed or changed config is cleaned up (`newArchEnabled` is gone from `app/app.json` in SDK 55) and no removed React Native API is used.
- S4. No behavior of the app changes: existing assertions are not weakened, deleted or skipped to get green.

## Baseline (main a9a4a1f, before the upgrade)

- `tsc --noEmit`: 20 errors, all in test files: `hooks/__tests__/use-quiz.test.ts` (5), `lib/__tests__/axios.test.ts` (4), `services/__tests__/auth.service.test.ts` (1), `services/__tests__/quiz.service.test.ts` (8), `services/__tests__/room.service.test.ts` (1), `stores/__tests__/room.store.test.ts` (1). Full list kept outside the repo in `/tmp/sdk58-baseline/tsc.txt`.
- `jest`: 58 suites and 625 tests pass. A first cold run showed 4 suites failing to load (reanimated import at `jest.setup.ts:3-4`, 555 tests); it did not reproduce on the second run, so the reanimated load is treated as flaky, not as the baseline.

## Tasks

- T1 [done] S2 — inline — record the exact baseline (tsc error list, jest totals) so it can be diffed after the jump; commit: see git log (docs(odd): record the SDK 58 baseline)
- T2 [done] S1, S3 — inline — bump dependencies with expo install expo@^58.0.0 --fix, align react-test-renderer, drop newArchEnabled; jest resolver + worklets mock; jest 58 suites / 625 tests green; commit: see git log (chore(app): upgrade to Expo SDK 58)
- T3 [ ] S2, S4 — worker — tsc is at 37 errors vs baseline 20: 17 new errors, all in source (see Log L4). Find the root cause and fix it without weakening types; commit: —
- T4 [ ] S2 — inline — `expo-doctor`, `expo export`/prebuild smoke on android, compare tsc and jest against the baseline, update docs that name the SDK (README, DESIGN.md if any); commit: —

## Risks (explorer map, see Log L2)

1. gesture-handler 2.28 → ~3.3 (root wrapper, two sheets, jest hook).
2. `react-native-worklets 0.5.1` is pinned exactly; SDK 58 bundles 0.13.x.
3. expo-router rewrote its navigation core; 5 files import `@react-navigation/*` directly.
4. Test toolchain: jest-expo 54→58, RNTL 13 vs RN 0.88, exact `react-test-renderer 19.1.0`.
5. Native dev build is needed to try it on a phone: new Expo Go supports SDK 58 only and is not available yet; `app/android` is generated and git-ignored.
6. SDK 59 is already on npm `next`; out of scope.

## Log

- L1 (user, verbatim): "mergeemos la rama de profile-avatar y luego upgradeemos a sdk 58 el proyecto"
- L2 (evidence): `feat/profile-avatar` was already merged into `main` (merge 2fd538a, `git merge-base --is-ancestor` true), nothing to merge. Explorer map: no hits for removed APIs (`InteractionManager`, `Modal animated`, RN `StatusBar` props, `ImageBackground`, `unstable-native-tabs`, `withLayoutContext`); `web.output` is already explicit `"static"` at `app/app.json:26`; `app/android` ignored by git, no `app/ios`.
- L3 (evidence): expo install --fix also moved TypeScript 5.9 -> 6.0.3, jest 29 -> 30, @types/jest 30, eslint-config-expo ~58. Kept @testing-library/react-native 13 (v14 needs test-renderer and async render; only expo-router/testing-library asks for it, unused). jest: 58 suites / 625 tests pass, same as baseline.
- L4 (evidence): 17 new tsc errors: tabs/_layout.tsx tabBarIcon params implicit any (7), expo-image Image not a JSX component (profile.tsx, profile-tab-icon.tsx, TS2607+TS2786, 4), GestureHandlerRootView has no children (app/_layout.tsx:62), haptic-tab.tsx ev implicit any, icon-symbol.tsx SF symbols (2), quizzes.tsx:121 no overload, profile.test.tsx:95 StyleSheet.flatten unknown. Trace: from expo-image build/Image.d.ts, module react resolves to react@19.3.0/index.js (the JS file) instead of @types/react; Image extends React.PureComponent is then untyped. REFUTED as cause (error count unchanged at 37): removing the jsx react-native override, TypeScript 5.9 instead of 6, allowJs false, customConditions empty. @types/react has a single copy (19.3.4) and every lib resolves it.
