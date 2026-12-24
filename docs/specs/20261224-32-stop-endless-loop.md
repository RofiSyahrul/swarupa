# An endless loop through a setup stops with an error

**Status:** planned. **Issue:** #32
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md), [0004](../adr/0004-own-signals.md)

An effect and a setup that start each other never stop, and there is no error. The same is true for a setup that adds its own component. Now both loops stop, and the error shows the code that causes the loop.

## Decisions

1. **Effects and components share one count of batches.** It goes back to 0 only when no effect and no component waits. An empty batch does not count, so `flush()` and microtasks have the same limit.
2. **The limit stays at 100 batches in a row.** One turn of an effect and a setup is two batches, so that loop stops after about 50 turns.
3. **In a loop with a signal, the change of the signal throws the error.** Effects have this behavior already. In a setup, the error goes to `reportError()` and the cleanups of the setup run.
4. **In a loop without a signal, the next component does not start.** `reportError()` gets one error that names the component. The element stays on the page without behavior, and can start when it comes on the page again.
5. **A component that leaves the page always stops, also above the limit.** No cleanup is lost.
6. **The limit for components is one batch higher than for signals.** A loop with both thus always gives the error at the change of the signal.
7. **The library calls `reportError()` directly at each place.** A shared function makes the bundle larger with gzip: 27 bytes more for a wrapper, and 33 bytes more for a shared `try` and `catch`.

## Design

The two messages are:

- `Endless loop: this change came after 100 batches in a row. Does an effect or a setup start itself again?`
- `Endless loop: <self-card></self-card> came on the page after 100 batches in a row. Does an effect or a setup start itself again?`

## Out of scope

- A batch that loses its waiting components when `reportError()` throws → #31
- The review of the error texts → #10
- A finite chain of more than 100 components, where each one adds the next, without an error → not planned
- A setup that adds two or more copies of its own component: the number doubles in each batch, so the page stops before the limit → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A loop through an effect and a setup stops with one error, with `flush()` and in microtasks. | `flush.test.ts`: the loop with `flush()` and in microtasks, one error with the line in the setup, and a later change that works. In three browsers, the page responds after the loop. | |
| A setup that adds its own component again and again has a defined and tested behavior. | `flush.test.ts`: one error that names the component, with `flush()` and in microtasks. The cleanups run when the components leave the page, and the last element starts when it comes on the page again. In three browsers, the page gets one error. | |
| Many separate changes, and a short chain of effects and setups, are not an error. | `flush.test.ts`: 200 separate changes that each start an effect and a setup, and a chain of 10 turns, with `flush()` and in microtasks. | |
| The size has less than 5,120 bytes. | `pnpm size`. | |
