/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',

  setupFiles: ['<rootDir>/jest.setup.ts'],

  // Reanimated 4.7 / Worklets 0.13: load the JS implementation instead of the
  // native one, otherwise Worklets throws "Native part of Worklets doesn't seem
  // to be initialized" on import. This resolver already wraps the Worklets one.
  resolver: require.resolve('react-native-reanimated/jest/resolver'),

  transformIgnorePatterns: [
    // pnpm-aware allowlist: `.pnpm` in the lookahead makes Jest treat anything
    // under node_modules/.pnpm/<pkg>@<ver>/node_modules/<pkg>/ as transformable,
    // because pnpm nests real package files there instead of at node_modules/<pkg>/.
    'node_modules/(?!(.pnpm|(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|react-native-reanimated|react-native-gesture-handler))',
  ],

  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '\\.(ogg|mp3|wav)$': '<rootDir>/jest.audio-stub.js',
  },

  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],

  collectCoverageFrom: [
    'components/**/*.{ts,tsx}',
    'hooks/**/*.ts',
    'lib/**/*.ts',
    'services/**/*.ts',
    'stores/**/*.ts',
    '!**/*.d.ts',
    '!**/*.test.{ts,tsx}',
    '!**/__tests__/**',
  ],
};
