# A component that fails undoes all its work

**Status:** implemented. **Issue:** #37

When `reportError()` throws an error, a component that fails keeps some of its work. After an error in a setup, no cleanup runs. After an error in a cleanup, the other cleanups do not run. Now all of them run. In a browser, `reportError()` does not throw, so this is a problem of tests.

The user skipped both gates. The user did not approve these decisions one by one.

## Decisions

1. **All cleanups run first, then the caller gets the error.** The batch still stops, as decision 2 of [#31](./20261224-31-keep-waiting-components.md) says.
2. **If more than one call of `reportError()` throws, the caller gets the first error.** The first error is usually the cause of the others.
3. **The error of a setup goes to `reportError()` before the cleanups run.** This is the sequence of today, and a log shows the cause first.
4. **All the work of the component counts, not only its own calls of `onCleanup()`.** An effect, a row of `each()` or a `bind()` that stays active is also work that nobody undoes.
5. **A value of `provide()` that still waits after the error stops in the next batch.** Such values stop at the end of a batch, and the error stops that batch. All values that wait stop together. One batch for each value can reach the limit of 100 batches in a row.
6. **There is no changeset.** #23 adds the tool for changesets.

## Out of scope

- The tool for changesets → #23
- An error in the cleanup of a row, when the component stays on the page → #58
- `reportError()` can get the same error again from an outer scope, when it throws → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| After an error in a setup, all cleanups of that component run. | `errors.test.ts`: the cleanups run in the same `flush()`, also for effects, rows and `bind()`. The caller gets the error of the setup. | The tests "… after an error in the setup …" and "bind() stops …" pass. In Chromium 161, Firefox 162 and WebKit 27.2, a listener of the setup did not answer a click. With the build of `main`, it did. |
| After an error in a cleanup, the other cleanups of that component run. | `errors.test.ts`: the other cleanups run in the same `flush()`, also for effects and rows. The provided values stop in the next batch. The caller gets the first error. | The tests "… after an error in a cleanup …", "… in its cleanup …" and "all provided values stop …" pass. In the same browsers, the cleanups of both rows ran, and the listener did not answer a click. With the build of `main`, no row stopped, and the listener answered. |
| Tests prove both with a `reportError()` that throws. | The new tests fail without the change, and pass with it. | With the source of `main`, the 9 new tests in `errors.test.ts` failed. With the change, all 357 tests of the repo pass. |
