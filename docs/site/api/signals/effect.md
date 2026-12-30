---
order: 30
---

# `effect()`

Runs a function now, and again when a signal that it read changes.

```ts
effect(fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `fn` | A function that reads signals. It gets no arguments, and `effect()` ignores its result. |

## Example

The effect starts and stops the timer when `isRunning` changes.

[Count-down](../../../../examples/count-down/)

`effect()` returns a function that stops it. A component that leaves the page also stops its effects.

## Details

- The first run is immediate. Each later run waits for a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide), so many changes cause only one run.
- It follows only the signals that the last run read. A signal in an `if` that did not run does not count.
- [`onCleanup()`](../setup/on-cleanup.md) in `fn` undoes the work of the last run before the next one. [`getAbortSignal()`](../setup/get-abort-signal.md) stops its request.
- To read a signal and not follow it, use [`untracked()`](untracked.md).
- If a run throws an error, the browser shows it in the console. The effect runs again after the next change.
- To change the page, use a [binding](../../guide/bindings.md). To calculate a value, use [`computed()`](computed.md).

## Limits

- An effect that always changes its own signal is an endless loop. Swarupa stops it after 100 runs, with an error.
- It does not follow signals that `fn` reads after `await` or in a timer.
