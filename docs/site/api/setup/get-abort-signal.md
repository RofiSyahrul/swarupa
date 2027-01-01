---
order: 45
---

# `getAbortSignal()`

Returns an [`AbortSignal`](https://developer.mozilla.org/docs/Web/API/AbortSignal) that stops a request when the current work goes away.

```ts
getAbortSignal()
```

> Needs `swarupa` 0.3 or later.

## Example

Each change of the name starts a new request, and stops the old one. An old answer thus never replaces a newer one.

[User search](../../../../examples/user-search/)

- The effect gives the signal to [`fetch()`](https://developer.mozilla.org/docs/Web/API/Window/fetch). Before the next run, the signal aborts, and the browser stops the request.
- A stopped `fetch()` throws an error. If [`aborted`](https://developer.mozilla.org/docs/Web/API/AbortSignal/aborted) is true, the name changed, or the component left the page. If not, the search failed.

The server of this site answers after one second, with at most 10 users. Type fast, and the number of stopped requests goes up. To use the folder in another project, write a server for the address in `data-url`.

## When it aborts

| Where you call it | When the signal aborts |
|---|---|
| In a setup | When the component leaves the page. |
| In the setup of a row | When the row goes away, or its component. |
| In [`onVisible()`](on-visible.md) | When the component leaves the page. |
| In an [effect](../signals/effect.md) | Before each next run, and when the effect stops. |
| In a [computed value](../signals/computed.md) | Before each next calculation, and when its component leaves the page. |

## Details

- Each call returns a new signal.
- Other functions of the browser accept an `AbortSignal` too. For an event listener, use [`on()`](on.md). It removes the listener itself.
- For work that has no `AbortSignal`, such as a timer, use [`onCleanup()`](on-cleanup.md).

## Limits

- Outside this work, it throws an error. An event handler and the code after `await` are outside. Call it before the first `await`. Then give the signal to the function that needs it, as the example does.
