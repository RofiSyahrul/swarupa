# An error that stops a batch does not lose the other components

**Status:** implemented. **Issue:** #31
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md)

When `reportError()` throws an error, it stops a batch of components. The components after it then never start or stop. Now they run in the next batch, as effects do. In a browser, `reportError()` does not throw, so this is a problem of tests.

## Decisions

1. **An error that stops a batch puts the components of the batch back in the queue.** They run in the next microtask or in the next `flush()`, as effects do.
2. **The batch still stops, and the caller still gets the error.** To catch the error and continue is different from effects, and hides the error from a test.
3. **The component that failed does not run again.** The full batch goes back in the queue, because a start or a stop does nothing when it is already done.
4. **The next batch has the usual sequence: first the stops, then the starts in document order.** Components that came on the page after the error are part of that batch.
5. **There is no changeset.** #23 adds the tool for changesets.

## Out of scope

- The cleanups of the component that failed → #37
- The tool for changesets → #23
- A batch that continues after `reportError()` throws → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| After an error stops a batch, the next batch starts and stops the components that still wait. | `flush.test.ts`: an error in a setup, then the other components start in document order, together with a new one. An error in a cleanup, then the other components stop and start. Each component runs one time. One test uses a microtask for the next batch, not `flush()`. | The last 3 tests in `flush.test.ts` pass. In Chromium 161, Firefox 162 and WebKit 27.2, the other component answered a click, and the other cleanup ran. With the build of `main`, neither occurred. |
| A test proves this with a `reportError()` that throws. | The new tests fail without the change, and pass with it. | With the `queue.ts` of `main`, the 3 new tests failed and the other 15 passed. With the change, all 18 pass. |
