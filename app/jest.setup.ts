/* eslint-disable @typescript-eslint/no-require-imports */

// Reanimated's `setUpTests()` is intentionally not called: it registers the
// toHaveAnimatedStyle matchers (no test uses them) and does `require('expect')`
// from inside its own folder, which pnpm cannot resolve. Worklets/Reanimated load
// their JS implementation through the `resolver` set in jest.config.js.

// Gesture handler — official Jest setup for react-native-gesture-handler.
require('react-native-gesture-handler/jestSetup');

// React Query: force notifications to run synchronously. Without this, the
// notifyManager batches updates via setTimeout(..., 0), which leaks timers
// past the test boundary and produces two visible symptoms:
//   1. "An update to HookContainer inside a test was not wrapped in act(...)"
//   2. "A worker process has failed to exit gracefully" (force-exit warning)
// The setScheduler override is a no-op for tests that don't use React Query.
import { notifyManager } from '@tanstack/react-query';
notifyManager.setScheduler((cb) => cb());

// Gesture handler 3 installs its UI-runtime bindings at import time through
// `Worklets.getUIRuntimeHolder`, which throws on the JS (non-native) Worklets
// that the jest resolver loads. Worklets ships this mock for that purpose.
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));

// Google Sign-In is a native module with no JS implementation: the auth store
// imports it for logout, so every suite that loads the store needs this mock.
// Suites that exercise it (lib/google-signin) declare their own mock.
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn().mockResolvedValue(true),
    signIn: jest.fn(),
    signOut: jest.fn().mockResolvedValue(null),
  },
}));

// expo-audio is a native module with no JS implementation: screens that play
// sounds import it through lib/audio, so every suite gets an inert player.
jest.mock("expo-audio", () => ({
  createAudioPlayer: () => ({
    loop: false,
    volume: 1,
    play: () => {},
    pause: () => {},
    remove: () => {},
    seekTo: () => Promise.resolve(),
  }),
  setAudioModeAsync: () => Promise.resolve(),
}));
