# An endless loop through a setup stops with an error

**Status:** implemented. **Issue:** #32
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md), [0004](../adr/0004-own-signals.md)

An effect and a setup that start each other never stop, and there is no error. The same is true for a setup that adds its own component. Now both loops stop, and the error shows the code that causes the loop.

## Decisions

1. **Only batches that start each other count, of effects and components together.** A batch that other code starts begins at 0. A count that goes back to 0 only when nothing waits gives false errors: separate changes that come quickly always have a batch that waits.
2. **The limit stays at 100 batches in a row.** One turn of an effect and a setup is two batches, so that loop stops after about 50 turns.
3. **In a loop with a signal, the change of the signal throws the error.** Effects have this behavior already. In a setup, the error goes to `reportError()` and the cleanups of the setup run.
4. **In a loop without a signal, the next component does not start.** `reportError()` gets one error that names the component. The element stays on the page without behavior, and can start when it comes on the page again.
5. **A component that leaves the page always stops, also above the limit.** No cleanup is lost.
6. **The limit for components is one batch higher than for signals.** A loop through both thus gives the error at the change of the signal. A setup that adds its own component and also changes a signal is two loops, and gives three errors.
7. **The library calls `reportError()` directly at each place.** A shared function makes the bundle larger with gzip: 27 bytes more for a wrapper, and 33 bytes more for a shared `try` and `catch`.
8. **There is also a limit of 10,000 batches in one task.** Only the browser knows that the function of a `MutationObserver` waits, so in such a loop the first count goes back to 0 each time. An endless loop never reaches the next task, where the second count goes back to 0. This reset starts from 1,000 batches, so the real limit is between about 9,000 and 10,000. A limit of 100 here gives false errors, for example for a stream with many chunks that are ready.
9. **Batches that `flush()` runs do not count for the limit of one task.** Correct code can call it many times in one task.

Two things changed during the build, with the approval of the user. Decisions 8 and 9 came with the new criterion about the `MutationObserver`. The review found the false errors, so decision 1 is new.

## Design

The two messages are:

- `Endless loop: this change came after 100 batches in a row. Does an effect or a setup start itself again?`
- `Endless loop: <self-card></self-card> came on the page after 100 batches in a row. Does an effect or a setup start itself again?`

The number is 10000 for the limit of one task.

## Out of scope

- A batch that loses its waiting components when `reportError()` throws → #31
- The review of the error texts → #10
- A finite chain of more than 100 components, where each one adds the next, without an error → not planned
- A setup that adds two or more copies of its own component: the number doubles in each batch, so the page stops before the limit → not planned
- More than 10,000 separate changes in one task, where each one waits for its microtask, without an error → not planned
- A loop through a function of a `MutationObserver` that calls `flush()` → not planned
- The name of the attribute in the error of a loop through `fromAttr()` → #7
- A changeset: the tool does not exist yet → #23

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A loop through an effect and a setup stops with one error, with `flush()` and in microtasks. | `flush.test.ts`: the loop with `flush()` and in microtasks, one error with the line in the setup, and a later change that works. In three browsers, the page responds after the loop. | The tests "an endless loop of an effect and a setup …" pass. In Chromium 161, Firefox 162 and WebKit 27.2, the loop stopped after 51 setups with one page error, its stack had the function with the change, and the next click worked. With the code of `main`, 3,000 setups ran, which was the limit of the script. |
| A loop through an effect and a `MutationObserver` that writes a signal stops with one error. | `flush.test.ts`: the loop stops with one error, and works again in a new task. Two groups of 6,000 separate changes in two tasks, and 20,000 calls of `flush()` in one task, are not an error. In three browsers, the page gets one error and responds. | The tests with `MutationObserver`, "in each task" and "calls of flush" pass. In the same browsers, the effect stopped after 10,001 runs, in less than 50 ms, with one page error. With `main`, 50,000 runs occurred, which was the limit of the script. |
| A setup that adds its own component again and again has a defined and tested behavior. | `flush.test.ts`: one error that names the component, with `flush()` and in microtasks. The cleanups run when the components leave the page, and the last element starts when it comes on the page again. In three browsers, the page gets one error. | The tests "a setup that adds …", "above the limit …" and "a component that removes itself …" pass. In the same browsers, the loop stopped after 102 setups with one page error that names `<x-card>`. All cleanups ran, and a new component started. |
| Many separate changes, and a short chain of effects and setups, are not an error. | `flush.test.ts`: 200 separate changes that each start an effect and a setup, and a chain of 10 turns, with `flush()` and in microtasks. | The tests "many separate changes …", "separate changes that each add a component …" and "a chain of 90 effects …" pass. In the same browsers, 300 chunks of a stream gave no error. |
| The size has less than 5,120 bytes. | `pnpm size`. | 3,342 bytes. `main` has 3,094 bytes. |
