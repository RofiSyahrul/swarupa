---
order: 40
---

# `onCleanup()`

Runs a function when the current work goes away: a component, a row, an effect or a computed value.

```ts
onCleanup(fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `fn` | A function that undoes work, such as a timer. It gets no arguments. |

## Example

The effect starts a timer, and the cleanup stops it. Click "Pause" to see it.

[Count-down](../../../../examples/count-down/)

## When it runs

| Where you call it | When `fn` runs |
|---|---|
| In a setup | When the component leaves the page. |
| In the setup of a row | When the row goes away, or its component. |
| In an [effect](../signals/effect.md) | Before each next run, and when the effect stops. |
| In a [computed value](../signals/computed.md) | Before each next calculation, and when its component leaves the page. |

## Details

- The last cleanup runs first, because later work can depend on earlier work.
- If one cleanup throws an error, the others still run.
- The functions of Swarupa add their own cleanups. You need `onCleanup()` only for other work: timers, observers, requests and other libraries.

## Limits

- Outside this work, it does nothing. An event handler and the code after `await` are outside. Call `onCleanup()` before them. This cleanup stops a request with an [`AbortController`](https://developer.mozilla.org/docs/Web/API/AbortController):

```ts
import { define, on, onCleanup } from 'swarupa';

define('user-search', ({ get }) => {
  let request: AbortController | undefined;
  onCleanup(() => request?.abort());
  on(get('button'), 'click', async () => {
    request?.abort();
    request = new AbortController();
    const { signal } = request;
    try {
      await fetch('/users', { signal });
    } catch (error) {
      if (!signal.aborted) throw error;
    }
  });
});
```
