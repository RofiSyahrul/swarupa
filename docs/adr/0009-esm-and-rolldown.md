# Publish ES modules, built with rolldown

Node does not run TypeScript files in `node_modules`, so the package needs a build. The package has ES modules, their types, and one minified file. A page without a bundler loads this file from a CDN with `<script type="module">`. There is no CommonJS, because the code runs in browsers.

We build with rolldown and `rolldown-plugin-dts`. tsup is not maintained anymore. tsdown uses rolldown and needs less configuration, but it is one more tool above the one that we need.

`publint` and `@arethetypeswrong/cli` check the built package in CI.
