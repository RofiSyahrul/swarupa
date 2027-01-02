# Use Swarupa together with htmx and Turbo

**Status:** implemented. **Issue:** #151
**ADRs:** [0001](../adr/0001-enhance-server-html.md), [0002](../adr/0002-setup-in-a-microtask.md), [0005](../adr/0005-lists-use-server-rows.md), [0008](../adr/0008-size-and-dependencies.md), [0016](../adr/0016-stable-api.md)

htmx and Turbo replace a part of the page with new HTML from the server. The documentation did not say what Swarupa then does, and no test used one of these libraries. A new guide says what works and what does not, and browser tests prove each of its statements.

## Decisions

1. **The library does not change.** In each case that goes wrong, other code changes elements that Swarupa controls. No case breaks a promise of Swarupa or needs a later break of the API.
2. **The tests use htmx 2, htmx 4 and Turbo 8.** npm installs htmx 2 by default, and the htmx project plans to change this to version 4 in 2027. The two htmx versions run the same tests. The guide names the exact versions.
3. **The guide recommends to replace the full component.** This is the simplest way. The state then starts again from the new HTML.
4. **If the state must stay, the component stays, and only a part inside it changes.** The parent listens with `delegate()`. Child components in the new part start themselves, and read the state with `readFromParent()`.
5. **The guide does not show how to bind again after an event of htmx or Turbo.** The names of the events are different in htmx 2, htmx 4 and Turbo, and Turbo Streams have no event after the change.
6. **The guide says not to morph a component with state.** `data-turbo-permanent` excludes it from a page refresh of Turbo, and `hx-morph-skip` from a morph of htmx 4.
7. **The tests also prove each limit that the guide names.** If a new version of htmx or Turbo changes a limit, a test fails, and we correct the guide.
8. **The tests are in `tests/htmx-and-turbo/`, a private package of the workspace.** It has htmx and Turbo as its dependencies, so `packages/swarupa/package.json` does not change. The user asked for this.
9. **The full run and CI run these tests in three browsers, and `pnpm test:old-browsers` does not.** In old browsers, they would mostly test htmx and Turbo. `pnpm test:affected` runs them after a change of the library or of this folder.
10. **The guide is one page for both libraries, with code blocks and no running example.** A running example needs a server that answers with HTML.

## Design

- `docs/site/guide/htmx-and-turbo.md`, after "Load a component late": what works, the two ways (decisions 3 and 4), lists, morphing, htmx and Turbo. "Components", "Lists" and "Comparison" link to it.
- The tests import `test`, with its check for errors, from `packages/swarupa/e2e/library.ts`. Their own `visit()` opens the page, and Playwright gives the answers of the server.
- `guide.test.ts` runs the code of the guide, and compares its versions with the installed ones.

The limits that the guide names and the tests prove:

| Case | Result |
|---|---|
| Only the content of a component is replaced | Its listeners and bindings stay on the old elements. |
| A morph keeps a component | The page has the value of the server, and the signal has the old one. |
| A row with a `data-key` comes into a list of `each()` | The next change of the list removes it. Without a `data-key`, it stays. |
| The content of this list is replaced, with its `<template>` | The next change removes all rows with a `data-key`, and adds none. |
| A new row of `each()` has `hx-*` attributes | They do nothing before `htmx.process()`. |
| htmx replaces an element with the same `id` | htmx writes over a bound `class` or `style`. htmx 4 also removes other bound attributes. `settle:0` prevents this. |
| `data-turbo-permanent` during the visit of a page | The component stops and starts again. |
| The user filters a list that reads its rows from the page, and comes back | The hidden rows are missing. With `getJson()`, they are there. |
| An inline script in the HTML that changes calls `define()` | The second time gives an error. With Turbo Drive, a file in the `<head>` works. |
| The user types in an input, and comes back | Turbo keeps the text, and htmx 2 does not. |
| A setup adds an element, and the user comes back | The element is there two times, if the setup does not look for it first. |

## Out of scope

- An error when other code replaces the `<template>` of a list → #206
- Tests with htmx 1, the extensions of htmx, or other libraries such as Unpoly → not planned
- A running example with a server → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Browser tests use htmx and Turbo. | `tests/htmx-and-turbo/` has tests with htmx 2, htmx 4 and Turbo 8, in the three browsers. CI runs them. | `pnpm test:affected`: "954 passed", 2 skipped. These include the 153 tests of this folder, 51 in each browser. The pull request has the result of CI. |
| They cover a new component, a component that goes away, and a replaced content of a component. | A test of each case with each library, and with the way of decision 4. | `htmx.test.ts` and `turbo.test.ts`, for example "a component keeps its state when only a part inside it changes". Without the code that stops a component, 9 tests failed in Chromium. |
| They cover a list of `each()`. | Tests of a replaced component with a list, and of the limits for lists. | "a list works after its component is replaced", "a list removes a row that htmx adds, except without a key", and the same tests with Turbo. |
| They cover the navigation of Turbo with its cache. | Tests of a visit, the Back button, the preview, `data-turbo-permanent` and a page refresh with a morph. | `turbo.test.ts`: "components work after a visit, and after the Back button", "a component starts in the preview, and again in the new page", and the tests of permanent components and of the morph. |
| A guide page says what works, and how to write a component whose content changes. | The page is on the built site. Its links and its accessibility are correct in the tests of the site. A review compares each statement with a test. | `/guide/htmx-and-turbo` at 390 and 1,440 pixels, in light and dark, in three browsers: no errors and no horizontal scrolling. `pages.test.ts` passed for it. `guide.test.ts` runs its code. A new subagent compared the statements with the tests, and its findings are corrected. |
| A bug, or a change that would break the API later, is corrected before 1.0. | No test finds one. `git diff origin/main -- packages/swarupa/src` is empty. | It is empty. `swarupa` still has 5,119 bytes. |
| A new function gets its own issue for a later version. | #206 has the error for the list. No other idea needs a new function. | #206 is open. |
