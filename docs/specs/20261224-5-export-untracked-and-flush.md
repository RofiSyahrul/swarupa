# A component can read without following, and run the waiting work now

**Status:** implemented. **Issue:** #5
**ADRs:** [0004](../adr/0004-own-signals.md), [0010](../adr/0010-separate-testing-package.md)

A component could not read a signal without following it. Only tests could run the waiting work immediately, through `swarupa/testing`. Now `untracked()` and `flush()` are in the public API, and `swarupa/testing` is gone.

## Decisions

1. **`flush()` throws an error while a setup, an effect, a computed value or a cleanup runs.** It promises that no work waits when it returns, and it cannot keep that promise there. An error is better than a wrong measurement, and a later version can permit the call without breaking code.
2. **The rule includes the setup of a row, the first run of an effect, and a call in `untracked()`.** An event handler also gets the error if an effect or a setup starts its event, for example with `element.focus()`. The same is true for an error handler of the page that runs in a batch.
3. **All other code can call `flush()`.** Examples are event handlers, timers, `onVisible()` callbacks and tests.
4. **The error goes the same way as each other error in that code.** A setup or an effect gives it to `reportError()`, and the other components and effects continue. The reader of a computed value gets it.
5. **`flush()` has no argument and returns nothing.** Code can change signals on the line before, so `flush(fn)` adds nothing.
6. **`untracked()` hides only the reader, not the owner.** An `onCleanup()` or an `effect()` in it still belongs to the current owner, so the owner undoes its work.
7. **`swarupa/testing` has no replacement entry.** The benchmark and the tests use the public `flush()`. The private helper `src/testing/dom.ts` stays, as ADR 0010 permits.

## Design

```ts
import { effect, flush, on, signal, untracked } from 'swarupa';

on(button, 'click', () => {
  open.value = true;
  flush(); // The page shows the change now.
  height.value = panel.offsetHeight;
});

effect(() => {
  save(draft.value, untracked(() => user.value)); // Only `draft` starts this effect again.
});
```

The message of the error is: `flush() cannot run in a setup, an effect, a computed value or a cleanup`.

## Out of scope

- The review of the names and the error texts → #10
- The API pages of both functions → #18
- A batch that loses its waiting components when `reportError()` throws → #31
- An endless loop between an effect and a setup → #32
- `batch()` → not planned
- `flush()` in a setup or an effect, without an error → not planned
- `flush()` in an `onVisible()` callback without `IntersectionObserver`: there, the callback runs in the setup → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `untracked(fn)` returns the result of `fn`, and the current reader does not follow the signals in it. | `signals.test.ts`: the result, an effect and a computed value that do not run again, an error in `fn`, and a cleanup in `fn`. `types.test.ts`: the type of the result. | The 4 tests with "untracked" in `signals.test.ts` and 1 in `types.test.ts` pass. In Chromium 161, Firefox 162 and WebKit 27.2, a change of the untracked signal did not run the effect. |
| `flush()` runs all waiting setups, cleanups and effects, until none waits. | `flush.test.ts`: setups, cleanups, effects, an effect that starts an effect, and an effect that adds a component. In a browser, a click handler measures the page after `flush()`. | The first 4 tests in `flush.test.ts` pass. In the same browsers, a click handler measured 120 px after `flush()`, and 0 px without it. |
| A call of `flush()` in an effect or a setup has a defined and tested behavior. | `flush.test.ts`: the error in a setup, the setup of a row, the first and a later run of an effect, a computed value, a cleanup and `untracked()`. The other work continues, and a later `flush()` works. | The tests "flush in …" in `flush.test.ts` and `visible.test.ts` pass. In the same browsers, a focus from an effect gave one page error with the message, and the other effect ran. |
| `swarupa/testing` does not exist anymore. | An import of `swarupa/testing` fails. `git grep` finds the name only in specs. `pnpm bench` prints its table. | The import failed with `ERR_PACKAGE_PATH_NOT_EXPORTED`. `git grep` found the name in 2 files, both specs. `pnpm bench` printed 6 cases. |
