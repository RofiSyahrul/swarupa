# A project can test its components without its own helpers

**Status:** implemented. **Issue:** #6
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0009](../adr/0009-esm-and-rolldown.md), [0010](../adr/0010-separate-testing-package.md), [0014](../adr/0014-lint-package.md)

Each project that tests a component writes the same helpers again. `swarupa-testing` now has them: `mount()`, `cleanup()` and `json()`. The entry `swarupa-testing/node` gives Node the browser globals.

## Decisions

1. **`mount(html)` needs exactly one top-level element, and returns it.** Zero or more than one is an error, as in `get()`. Text next to the element is also an error, because it would go away silently.
2. **`mount()` adds its element to the end of the page, and `cleanup()` removes the elements of all calls.** A test can thus mount two components.
3. **Both functions call `flush()`.** The setups or the cleanups are complete when the function returns.
4. **`cleanup()` does not run automatically.** The user writes `afterEach(cleanup)` one time, in the setup file of the tests. `node:test` has no global `afterEach`, so an automatic call would work in some test runners only.
5. **`json()` returns text, for use in `mount()`.** It escapes `<` in the data, so `</script>` in the data does not end the tag. Data for which `JSON.stringify()` has no text is an error with the name.
6. **`swarupa-testing/node` is an import without exports.** With `node --import`, the globals exist before `user-event` loads. If `user-event` loads first, it uses no document.
7. **If a `document` exists, the import keeps it and adds only the missing functions.** Some test runners, such as Vitest, can make their own document.
8. **`reportError()` in Node sends an `error` event to the window.** If no listener calls `preventDefault()`, it throws the error outside the current code, and the test run fails. A test run with a broken component thus fails.
9. **`reportError()` is the only function that the import adds.** Swarupa needs no other function that both Node and happy-dom do not have.
10. **`@happy-dom/global-registrator` is an optional peer dependency.** A project that tests in a real browser does not install it.
11. **The peer dependency on `swarupa` is `workspace:^`.** The package uses only the public API, so each patch version of `swarupa` works. A test compares the versions of the three packages.
12. **The package stays `private` with version `0.0.0`.** There is no changeset, because #23 adds the tool.

## Design

```js
// setup-tests.js, for `node --import ./setup-tests.js --test`
import 'swarupa-testing/node';
import { afterEach } from 'node:test';
import { cleanup } from 'swarupa-testing';

afterEach(cleanup);
```

```ts
const chart = mount(`<week-chart>${json('week', { total: 7 })}<output></output></week-chart>`);
assert.equal(chart.querySelector('output').textContent, '7');
```

`GLOSSARY.md` gets the word "Mount": to put HTML on the page in a test, and start its components.

## Out of scope

- The guide for tests and the API pages → #18
- The review of the names and the error texts → #10
- The settings of Changesets for the peer dependency → #23
- Tests of the library in three browsers → #4
- `swarupa-testing` in the tests of `swarupa`: ADR 0010 excludes it → not planned
- An automatic `cleanup()` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `mount(html)` puts the HTML on the page, starts its components and returns the element. `cleanup()` removes it and stops the components. | `mount.test.ts`: the setup is complete after `mount()`, and the cleanup after `cleanup()`. Two calls, and zero or two elements. In Chromium, `mount()` and `cleanup()` do the same. | The 8 tests in `mount.test.ts` pass; without `flush()`, 3 fail. `package.test.ts`: "mount, json and cleanup work in a browser" passes. By hand, the same page gave the same results in Chromium 161, Firefox 162 and WebKit 27.2. |
| `json(name, data)` makes the script tag that `readJson()` reads. | `json.test.ts`: `readJson()` returns the same data, also with `</script>`, `<!--` and quotes. `undefined` is an error with the name. | The 4 tests in `json.test.ts` pass. The package test reads the data in Chromium and in Node. |
| `swarupa-testing/node` gives Node the browser globals of happy-dom, and the functions that Node does not have, such as `reportError()`. | `node.test.ts`: an error in a setup sends the event, and fails the test run without `preventDefault()`. An existing document stays. In the test project, a test passes with the setup file above. | The 7 tests in `node.test.ts` pass, and "the tests of a project pass in Node with a setup file". By hand, `user-event` worked with this setup file. Vitest 5.1 with jsdom kept its document, and an error in a setup failed its run. |
| The main entry works without happy-dom. | `package.test.ts`: before the project installs happy-dom, Node imports the main entry, the typecheck passes, and `mount()` works in Chromium. | `package.test.ts`: the 2 tests in "without happy-dom" pass. They run after "a correct component passes the typecheck". |
| `swarupa` is a peer dependency, and the build does not include it. | `package.test.ts`: the packed `package.json` has the peer, and `dist/index.js` imports `swarupa`. In the test project, `mount()` starts a component of the installed `swarupa`. | "swarupa is a peer dependency, and its code is not in the build" passes. With the code of `swarupa` in the build, this test and the browser test failed. |
| The package gets the same checks as `swarupa`, and both have the same version. | `pnpm check` includes its lint, types and tests, and each part fails with a defect. `publint` and `attw` pass. A test compares the versions. | `pnpm check` passes with 244 tests, and `pnpm test:package` with 31. A class component, an incorrect type and a file without use failed `pnpm check`. A wrong path failed `publint` and `attw`. Version 0.0.1 failed "all packages have the same version". |
