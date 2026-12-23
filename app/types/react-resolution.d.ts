// Under pnpm, `react` is reachable from the store directory of some libraries
// (e.g. expo-image) but `@types/react` is not, so their `import 'react'` falls
// back to react/index.js and every `React.*` type is lost. Declaring the module
// here makes TypeScript use the single installed @types/react everywhere.
declare module 'react' {
  import React = require('@types/react');
  export = React;
}
