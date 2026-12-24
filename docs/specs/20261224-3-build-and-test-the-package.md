# The packed packages work in another project and in a plain HTML page

**Status:** implemented. **Issue:** #3
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0009](../adr/0009-esm-and-rolldown.md), [0013](../adr/0013-browser-support.md), [0014](../adr/0014-lint-package.md)

Node does not run TypeScript in `node_modules`, so the source cannot be the package. A build now makes JavaScript and types of `swarupa` and `swarupa-lint`. A test installs the packed files in a project outside the repo and uses them there.

## Decisions

1. **The repo uses `src/`, and the package uses `dist/`.** `publishConfig` has the paths of the package, and pnpm uses them when it packs. Tests, Biome and the benchmark thus need no build.
2. **Only pnpm packs the packages.** `npm pack` ignores these paths and makes a package that does not work. A `prepack` script builds first, so that a package never has old code.
3. **One build script has a list of the packages.** #6 adds `swarupa-testing` to this list.
4. **The minified file is `dist/swarupa.min.js`.** The fields `unpkg` and `jsdelivr` point to it, so that the short CDN address works. It has no export, because a bundler uses the normal entry.
5. **The minifier makes the minified file hard to read, without a separate obfuscator.** It shortens local names and private members, and removes comments and line breaks. The lightest preset of `javascript-obfuscator` makes 6,108 bytes from 3,109, and the limit is 5,120.
6. **There are no source maps.** `dist/index.js` is not minified, so users can read and debug it.
7. **`pnpm size` and the minified file share their build settings.** The check thus measures the file that users get. `--base` continues to work.
8. **The JavaScript of `swarupa` targets ES2022. `swarupa-lint` still needs Node 24.** ADR 0013 sets the first target.
9. **`attw` uses its profile `esm-only`.** It ignores CommonJS and the old module resolution of Node, because ADR 0009 excludes CommonJS.
10. **The test project uses TypeScript and Vite, in a temporary folder.** pnpm installs the packed files there. The project cannot find the source, and pnpm shows a dependency that a package does not declare.
11. **The typecheck of the test project has `skipLibCheck: false`.** It thus also checks the types in the packages.
12. **Playwright uses Chromium only.** This test shows that the package is complete. #4 tests the behavior in three browsers.
13. **`pnpm test:package` is a separate command, not a part of `pnpm check`.** It needs the network, an install and a browser. CI and `/verify` run it.
14. **CI runs it in a second job, `package`, in `check.yml`.** It runs in parallel with `check`. #24 must thus require two checks.
15. **Dependabot also updates the test project.** Its folder is not in the workspace.
16. **Both packages stay `private` with version `0.0.0`.** There is no changeset, because #23 adds the tool.

## Design

`pnpm build` writes `dist/` of each package. `pnpm test:package` does these steps:

1. Pack both packages. This also builds them.
2. Run `publint` and `attw` on the packed files.
3. Copy the test project to a temporary folder, and install the packed files.
4. Bundle only `on()` from the installed package. The code of the other functions must be gone.
5. Run its typecheck and its build. Open the result in Chromium and use the component.
6. Open a plain HTML page that loads the installed `swarupa.min.js` from a local server.
7. Run ESLint, Oxlint, Biome and the command `swarupa-lint` on correct and incorrect files.

```html
<script type="module">
  import { define, on } from 'https://unpkg.com/swarupa';
</script>
```

## Out of scope

- The build and the test of `swarupa-testing` → #6
- Tests of the behavior in Firefox and WebKit → #4
- Changesets, and a release that packs with pnpm → #23
- The test with the real CDN, and the second required check → #24
- CommonJS → not planned
- An obfuscator → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| rolldown and `rolldown-plugin-dts` build ES modules and types of `swarupa` and `swarupa-lint`. | `pnpm build` writes the files. The packed packages have `dist/`, and no `src/`. | `package.test.ts`: "has JavaScript and types, and no source" passes for both packages. |
| The package has one minified file for `<script type="module">`. | A test: the file has one line, no comments, and no internal names such as `runWith`. It has less than 5,120 bytes with gzip. | `package.test.ts`: "the minified file is small and hard to read". `pnpm size`: 3,083 bytes. Without `minify`, the test failed. |
| `publint` and `@arethetypeswrong/cli` find no problem. | Both run on the packed files in `pnpm test:package`. With an incorrect path in `publishConfig`, the command fails. | The 4 tests of both tools pass. With `dist/wrong.js` in `publishConfig`, both tools failed for `swarupa`. |
| A small test project installs the packed file, and its typecheck, build and component work. | In Chromium, a click changes the text. After `flush()`, the click handler measures the new size. An incorrect type in the project fails the typecheck. | `package.test.ts`: "works after a build with Vite" measures 120 px, and "an incorrect type is an error" gets TS2322. By hand, the component also worked in Firefox 162 and WebKit 27.2. |
| A plain HTML page works with the minified file and without a bundler. | In Chromium, the same component works on the page, without errors in the console. | `package.test.ts`: "works in a plain HTML page with the minified file". By hand, the page also worked in Firefox 162 and WebKit 27.2, without errors. |
| The packed `swarupa-lint` works in ESLint, Oxlint and Biome, and as a command. | Each one accepts the correct file, and rejects the incorrect file with the message of the rule. | The 10 tests of "the packed swarupa-lint" pass. Without the dependency `oxc-parser`, the command failed. |
| CI runs all of this. | The job `package` is green on the pull request. A temporary commit with a defect makes it red. | [Green](https://github.com/RofiSyahrul/swarupa/actions/runs/51613764399): 22 tests pass in `package`. [Red with a wrong path](https://github.com/RofiSyahrul/swarupa/actions/runs/51614338685): 5 tests fail in `package`, and `check` is green. |
