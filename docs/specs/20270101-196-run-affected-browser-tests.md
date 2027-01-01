# One command runs the browser tests that a change can affect

**Status:** planned. **Issue:** #196
**ADRs:** [0013](../adr/0013-browser-support.md)

An agent ran all 2,493 browser tests on the local computer for almost each change. `pnpm test:affected` now runs only the tests that the change can affect. CI still runs all tests, and these repeat less work on each page.

## Decisions

### The local run

1. **The local run has only the affected tests, and CI has the full run.** A problem of the site that only Firefox or WebKit has can thus appear first in CI.
2. **The command compares the files with the commit where the branch left `origin/main`.** Later commits on `main` are not a part of the change. New files and changes without a commit count too, because an agent tests before it commits. The command does not run `git fetch`, because a newer `main` does not move this commit.
3. **A change to one page of the documentation runs three groups of tests.** These are the tests of this page, the short tests that read all pages, and each test file that contains its address. Without the third group, a removed heading could break `menus.test.ts` first in CI.
4. **The imports decide which examples a change of the library affects.** An example is related if it imports a function whose code uses the changed file. Nobody must keep a list.
5. **A file that the command does not know runs all tests in Chromium, with a message.** The lockfile, the config of Playwright and the config of the site do the same. All of these also run the tests of the library in three browsers. A list has the files that cannot affect a browser test, and the command prints that it skips them.
6. **`--also firefox` and `--also webkit` add a browser. `--list` prints the selection, and builds nothing.**
7. **The command builds the site and starts its server only if a selected test needs them.** The tests of the library then run while another worktree uses the port 4521.
8. **The config sets two workers everywhere.** More workers gave false failures on a busy computer.

### The full run

9. **Only Chromium loads each page in each size.** It loads at 320, 390 and 1,440 pixels. Firefox and WebKit load at 390, and then change the size. The cost: a problem that appears only during the load in one size can stay hidden in Firefox and WebKit.
10. **No browser loads a page again for its dark theme.** The test changes the theme of the open page. `shell.test.ts` tests how a page gets its theme.
11. **Only Chromium opens each page without JavaScript.** Firefox and WebKit open one page of each type, because the menu and the buttons come from the shared shell. The cost: a problem of one page without JavaScript can stay hidden in these two.
12. **One test checks all its sizes and themes before it fails.** Its message names each wrong one.
13. **The jobs of CI and the ruleset do not change.**

## Design

`scripts/affected-tests/` has the command. `rules.ts` changes a list of files into a selection. `main.ts` reads Git, builds, and starts Playwright one time with one `--grep`. This expression can name the browser, the file and the page.

| Change | Tests |
|---|---|
| `packages/swarupa/src/` | All tests of the library in three browsers, and the related examples |
| `docs/site/<page>.md` | Decision 3 |
| `examples/<name>/` | Its test, the pages that show it, `text-files`, and each test file that contains its name |
| The shell, the shared components, `design/` | One page of each type, the short tests that read all pages, and `menus`, `shell` and `transitions` |
| One feature of the site | Its test files and its pages |
| `benchmarks/results/` | `benchmarks`, `text-files`, and the pages with results |
| A test file | This file. The tests of the library run in three browsers |

All tests run in Chromium, except where the table says "three browsers". One list has one page of each type. The command and `no-javascript.test.ts` use it.

## Out of scope

- Two runs at the same time on one computer, with a different port for each worktree → not planned
- A selection of tests in CI → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `pnpm test:affected` builds what the tests need, and runs the tests of the table, also for changes without a commit. | `rules.test.ts` has each row of the table. A run with a change without a commit and with a new file | |
| The command prints which tests it selected, and why. | The output of the same run | |
| It does not ignore an unknown file without a message. | `rules.test.ts`. A run with a new file in the root | |
| If no change can affect a browser test, the command says so and starts no browser. | `rules.test.ts`. A run with a change only in `docs/adr/` | |
| A person can add Firefox or WebKit. | `rules.test.ts`. A run with `--also firefox` | |
| `pnpm test:browser` uses at most two workers locally, and two in CI. | The line "using 2 workers" in both logs | |
| `AGENTS.md`, `/verify` and `/benchmark` ask for the affected tests locally and the full run in CI. `/dev` agrees. | A new subagent plans a realistic change with these files | |
| The jobs of CI run all tests of the full run. | The sum of the six jobs is equal to `playwright test --list` | |
| The spec has the time and the number of tests for a change to one page, one example and the library, before and after. | Measured on one computer | |
| The links and the meta data are checked only in Chromium. | `playwright test --list` | |
| Firefox and WebKit load each page one time in `pages.test.ts`. | `playwright test --list`, and the requests of one test | |
| Each page is checked at 320, 390 and 1,440 pixels, in light and dark, in three browsers. 320 needs one theme. | A temporary wide element that shows in only one size and theme, for each of the five states | |
| Chromium does the accessibility check in both sizes and both themes. | A temporary weak contrast in only one size and theme, for each of the four states | |
| The message of a failed test names the page, the size and the theme. | The messages of the two checks above | |
| A wide element fails in three browsers. A weak contrast and a wrong link fail in Chromium. | The temporary defects | |
| The spec has the number of tests and the test time of each browser, before and after. | The logs of CI | |
