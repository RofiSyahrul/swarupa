# A signal can stay in the browser, and an old request stops

**Status:** implemented. **Issues:** #147, #148
**ADRs:** [0006](../adr/0006-bind-and-the-signal-wins.md), [0008](../adr/0008-size-and-dependencies.md), [0016](../adr/0016-stable-api.md)
**Supersedes:** [#16](./20261225-16-docs-site-shell.md) decision 4, [#102](./20261227-102-run-text-components.md) decision 10

A component that keeps a choice of the user must catch each error of the storage, and connect the storage with a signal. An effect that sends a request must stop the old request itself. `savedSignal()` and `getAbortSignal()` now do this work.

The user approved all decisions.

## Decisions

### `savedSignal()`

1. **`savedSignal(key, { parse, storage })` returns a signal, and each call makes a new one.** To share it, an author puts it at the top of a file, as with `signal()`. A list of all keys would connect two calls with the same key, but it needs about 35 bytes more. A function that returns the signal needs 15 bytes more, and one more step for each author.
2. **Two calls with the same key on one page do not follow each other.** The documentation has this limit.
3. **Without `parse`, the storage has the text itself.** A script without Swarupa can then read it. With `parse`, it has JSON.
4. **`parse` gets the saved value after `JSON.parse()`, as `unknown`, and returns the value of the signal.** It can check the value, and also change it, such as a text into a `Date`. Zod uses the same word. If it got the text, a simple text would have quotes. It must accept the JSON of its own result, and cannot return a promise.
5. **The value is `null` without a saved value, for JSON that is not correct, and after an error in `parse`.** A write of `null` removes the saved value.
6. **`storage` is a function that returns the storage. The default is `() => localStorage`.** A blocked browser throws an error when code reads `localStorage`, and the library can catch it only in a function. Each object with `getItem()`, `setItem()` and `removeItem()` works, if it answers immediately.
7. **A write goes to the storage immediately. If the storage refuses it, the signal keeps the new value, without an error.** If `JSON.stringify()` throws an error, for example for a circular object, the write throws it and changes nothing. JSON leaves out `undefined` and functions without an error, and the documentation says so.
8. **The signal follows the other tabs until its scope goes away.** At the top of a file, this is until the page closes.
9. **For a different value from the server, the page recommends `saved.value ?? serverValue`.** If the first paint must be correct, it recommends a script in the `<head>`, or a storage that uses a cookie.

### `getAbortSignal()`

10. **`getAbortSignal()` returns a new `AbortSignal` that aborts with the current scope, effect or computed value.** Svelte has the same name.
11. **Outside a scope, it throws an error.** The rule for the names with `get…` says this. A signal that never aborts hides the mistake.

### The site and the examples

12. **`command-tabs` and `theme-button` use `savedSignal()`.** A choice thus also changes the other open tabs. The script that sets the theme before the first paint stays.
13. **`site-search` uses `getAbortSignal()`.** A new search stops the request of the old one.
14. **`draft-field` uses `savedSignal()`, and `user-search` uses an effect with `getAbortSignal()`.** `user-search` moves to the page of `getAbortSignal()`, and is the example for effects in the guide. `shown-columns` is new: it saves a list with `parse`, without a library. The user added two more examples after the build: `visit-count` uses `sessionStorage`, and `last-visit` changes a text into a `Date`.
15. **There is no new dev dependency for Zod, Valibot and ArkType.** One test by hand proves that they work.
16. **The search of the site is a `GET` route, and not an Astro Action.** The client of an action accepts no signal, and Astro does not export the function that reads its answer. A page that was open before the deploy must load again before its search works.

## Design

```ts
const theme = savedSignal('theme'); // Signal<string | null>
const view = savedSignal('view', { parse: (value) => View.parse(value) });
const tab = savedSignal('tab', { storage: () => sessionStorage });

effect(() => {
  load(`/users?name=${name.value}`, getAbortSignal());
});
```

- The event `storage` with the same key, or without a key after `clear()`, reads the storage again.
- After the Back button, Firefox shows an old value, and Chrome shows the new one. The page has this limit. The WebKit of Playwright loads the page again, so Safari is not tested.
- The API pages have no note about the version. The next deploy of the site thus waits until `swarupa` 0.3 is on npm, as `/release` says. The landing page, "Signals", "Tests", "Limits", "How it works" and `on-cleanup.md` change too.
- The library has 4,661 bytes. Before, it had 4,449, and the limit for this change was 4,669.

## Out of scope

- Two calls with the same key that follow each other → not planned
- A storage that answers with a promise → not planned
- A message when the storage refuses a write → not planned
- The newest value after the Back button in Firefox → #170

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #147: Without a function, the value is the text or `null`, and the storage has no quotes. | Unit test in `saved-signal.test.ts` | "without parse, the value and the storage have the same text, or none" passes. |
| #147: With a function, the value has the type of its result. Zod, Valibot, ArkType or no library works. | `types.test.ts`, a unit test without a library, and one test by hand with the three libraries | The type test and "with parse, the storage has JSON …" pass. By hand, Zod 4.6.7, Valibot 1.6.0 and ArkType 3.0.11 gave the saved object back, and `null` for old data. Their types are correct in `tsc`. |
| Decision 4: `parse` can change the value. | Unit test: a `Date` is the same after a new read | "parse can change the value, such as a text into a date" passes. |
| #147: If the function throws an error, the value is `null`. | Unit tests: an error in `parse`, and JSON that is not correct | "old data gives null, and the next write replaces it" passes with three old texts. |
| #147: `null` removes the saved value. | Unit test, with and without `parse` | The first two tests of `saved-signal.test.ts` pass. |
| #147: If the browser blocks the storage, the signal works until the page closes. | Unit test: each method throws, and also the function `storage`. Browser tests of `command-tabs`, `theme-button` and `draft-field` | "a blocked storage, or a full one, gives no error …" passes. The three browser tests with a blocked storage pass in the three browsers. |
| #147: A change in another tab changes the signal. | Browser test with two pages: a change, a removal and `clear()` | "savedSignal keeps its value after a reload, and follows the other tabs" in `e2e/saved-signal.test.ts`, in the three browsers. Without the change of the signal, it failed. |
| #147: An author can select `sessionStorage`. | Browser test, and a unit test with an own storage | "savedSignal in the sessionStorage stays in its own tab", in the three browsers, and "storage selects another storage". |
| #147: `swarupa` has no new dependency. | `package.json` has no `dependencies`, and `pnpm test:package` passes | There are no `dependencies`. `pnpm test:package`: 34 tests pass. |
| #147: The function has a page, an example and a type test. The page describes a different value from the server. | `saved-signal.md`, its four examples with their browser tests, `types.test.ts` | All exist and pass. "If the server sent a different value" has the script in the `<head>` and the cookie. |
| #147: A component of the site uses it. | `commands.test.ts` and `shell.test.ts`, with a choice that changes a second tab | "a tab applies to the other open pages" and "a choice also changes the other open tabs", in the three browsers. Both failed with the defect. |
| Decision 7: A value that JSON cannot contain changes nothing. | Unit test with a circular object | "a value that JSON cannot contain throws an error, and changes nothing" passes. |
| #148: In an effect, the signal aborts before the next run and when the effect stops. | Unit tests in `get-abort-signal.test.ts` | "in an effect, the signal aborts before the next run and when the effect stops". It failed without the cleanup. |
| #148: In a setup, a row or `onVisible()`, it aborts when the scope goes away. | Three unit tests | The tests for a setup, a row and `onVisible()` pass, and failed without the cleanup. |
| #148: Outside a scope, the behavior is decided and documented. | Unit test: an error after `await`. Review of `get-abort-signal.md` | "outside a scope, also after await, it throws an error" passes. "Limits" on the page says it. |
| #148: The function has a page, an example and a type test. | `get-abort-signal.md`, `user-search` with its browser test, `types.test.ts` | All exist. `user-search.test.ts` passes in the three browsers. |
| #148: It has real use outside `examples/`. | Browser test: a new search on the site stops the old request. The tests of the search pass. | "a new search stops the request of the old one" in `shell.test.ts`, in the three browsers. It failed without the cleanup. It replaces "an old answer does not replace a new one", because the old answer does not come now. |
| Both: The full browser code has less than 5,120 bytes, and at most 4,669. | `pnpm size` | `pnpm size`: 4,661 bytes. |
| Both: A bundle without the new functions does not have their code. | `pnpm test:package` | The bundle with only `on()` has no `localStorage` and no `AbortController`. |

The full `pnpm test:browser` has 2,355 passed and 3 skipped.
