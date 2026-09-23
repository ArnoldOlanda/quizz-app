/* eslint-disable @typescript-eslint/no-require-imports */

// Reanimated 4 — official mock entrypoint. Must run before gesture-handler setup.
require('react-native-reanimated').setUpTests?.();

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
