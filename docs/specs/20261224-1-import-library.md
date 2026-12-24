> **Superseded in part by [#11](./20261225-11-compare-signal-engines.md):** decision 4 (the signal benchmark is in `benchmarks/signals/`, with three other engines).

# The repo has the library, its tests and its lint rules

**Status:** implemented. **Issue:** #1
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0010](../adr/0010-separate-testing-package.md), [0014](../adr/0014-lint-package.md)

The repo had the design, but no code. This change adds the library, its checks and the package `swarupa-lint`. `pnpm check` and a commit hook run all checks.

## Decisions

1. **The first commit of the library keeps the behavior and the API of the source.** Only comments and tests change, to agree with the coding standards.
2. **This pull request also fixes the bugs that the review finds.** Each fix is a separate commit with a test that failed before. A fix that changes the public API needs the user's approval.
3. **`swarupa/testing` stays for now.** The tests and the benchmark need `flush()` until it is public.
4. **The signal benchmark is `benchmarks/signals.ts`, in a private workspace package.** `@preact/signals-core` is a dependency of that package only.
5. **The style rules are Biome plugins in `biome-plugins/`.** They reject `switch`, `private`, `protected` and class members that start with `_`.
6. **Biome also limits relative imports.** They go up at most two parents, and a package does not import files outside its folder.
7. **`swarupa-lint` has the rules `use-define` and `selectors`.** ADR 0014 has the entries for each linter.
8. **The option `markup` of `selectors` is a path pattern.** `{dir}` is the folder of the script. `{name}` is its file name without `.client.ts` or `.ts`, and the same for `.js`.
9. **The rules get their files from the user, not from fixed paths.** In ESLint and Oxlint, the linter config selects the scripts. The command reads pairs of `scripts` and `markup`.
10. **A pattern of the command that finds no script is an error.** A missing markup file is an error in the command and in the plugin. A check without input hides a typing error.
11. **`selectors` reads only `.astro` markup.** Another file type is an error. The reader finds import aliases in `imports` of the nearest `package.json`.
12. **In this repo, Biome runs `use-define` on the tests of the library.** The library itself must extend `HTMLElement`, so the rule does not check it.
13. **`pnpm size` fails at 5,120 bytes or more.** It bundles `src/index.ts` with rolldown for ES2022. `pnpm check` runs it too.
14. **Lefthook runs all parts of `pnpm check` on the full repo, in parallel.** A filter on file names can miss a problem, for example a link to a deleted file.
15. **All packages stay `private` with version `0.0.0`.** There is no changeset, because the tool does not exist yet.

## Design

```js
// ESLint. Oxlint has the same rules and options in its own config.
import swarupa from 'swarupa-lint';

export default [
  {
    files: ['src/**/*.client.ts'],
    plugins: { swarupa },
    rules: {
      'swarupa/use-define': 'error',
      'swarupa/selectors': ['error', { markup: '{dir}/{name}.astro' }],
    },
  },
];
```

A project with Biome adds `"plugins": ["swarupa-lint/useDefine"]` to `biome.json`. For `selectors`, it runs the command `swarupa-lint` with this field in `package.json`:

```json
"swarupa-lint": {
  "selectors": [{ "scripts": "src/**/*.client.ts", "markup": "{dir}/{name}.astro" }]
}
```

## Out of scope

- The build of `swarupa-lint` and its test from outside → #3
- Tests of the library in three browsers → #4
- The end of `swarupa/testing` → #5
- The `selectors` step in `pnpm lint`, with the first components → #16
- `.html` markup, if the examples need it → #17
- The API pages of the library, and the documentation pages of `swarupa-lint` → #18
- The release workflow with three packages → #23
- The first version of `swarupa-lint` on npm → #24
- A comment that ignores an error of the command → not planned
- `use-define` in the command → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `packages/swarupa/src` has the library with its tests, and all tests pass. | `pnpm test`. The source has 101 tests, and none is missing. | `pnpm test`: 191 tests pass. The import commit has the 101 tests of the source. By hand, the minified bundle worked in Chromium 161, Firefox 162 and WebKit 27.2: start, click, property, move, list and focus. |
| The signal benchmark is in `benchmarks/`, not in the package. | `pnpm bench` ends with a table. The package has no `bench` folder and no Preact. | `pnpm bench` printed the table of 6 cases. `packages/swarupa` has no `bench` folder, and its `package.json` has no Preact. |
| The lint rules for private members, `switch` and imports run in `pnpm lint`. knip finds dead code. | Put one defect of each kind in a file. `pnpm lint` fails for each one. | `pnpm lint` failed for `switch`, `private`, `_a`, an import of `../../y.ts` from a package, and an unused file. |
| `swarupa-lint` has `use-define` and `selectors` for ESLint and Oxlint, `use-define` for Biome, and a command for `selectors`. | Tests run each real linter and the command on a small project, with correct and incorrect files. | `use-define.test.ts`: 8 files in each of the 3 linters. `selectors.test.ts`: 19 cases in ESLint, in Oxlint and with the command. |
| The command fails when a pattern finds no script, or when the markup is missing. | Tests of the command. | `command.test.ts`: "a pattern that finds no script is an error". `selectors.test.ts`: "a missing markup file is an error". |
| `use-define` runs in `pnpm lint` on the tests of the library. | Put a class component in a test file. `pnpm lint` fails. | `class A extends HTMLElement {}` in a test file of the library: `pnpm lint` failed with "Make a component with define()". |
| Lefthook runs the checks before each commit. | A commit with a defect fails, and the same commit without it passes. | A commit with a `switch` stopped: "1 failed, 3 passed". The commit without it passed all 4 jobs. |
| A check fails when the full browser code has 5,120 bytes or more, minified, with gzip. It shows the size. | Unit tests at 5,119 and 5,120 bytes. `pnpm size` shows the size. | `size-check/rules.test.ts` at 5,119 and 5,120 bytes. `pnpm size`: "swarupa has 2,991 bytes, minified, with gzip. It must have less than 5,120.". The import had 2,902. With a limit of 2,900, the command failed. |
| The import is new commits with new messages. No text names the project that the code comes from. | Search the files, the commits and the pull request for its name. | A search of the files, the full diff and the commit messages found nothing. |
