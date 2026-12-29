---
order: 35
---

# `readOnEvent()`

Makes a read-only signal that reads a value now, and again on each event.

```ts
readOnEvent(target, type, fn, options)
```

> Needs `swarupa` 0.2 or later.

## Parameters

| Parameter | Description |
|---|---|
| `target` | An element, the `document`, the `window`, a media query from [`matchMedia()`](https://developer.mozilla.org/docs/Web/API/Window/matchMedia), or another [`EventTarget`](https://developer.mozilla.org/docs/Web/API/EventTarget). |
| `type` | The name of the event, such as `'scroll'`, or a list of names. |
| `fn` | A function that returns the value. It gets the event, or `undefined` for the first value. |
| `options` | Optional. The options of [`addEventListener()`](https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener), for example `{ capture: true }`. |

## Example

One signal follows a media query, and the other one follows the scroll position:

[Page header](../../../../examples/page-header/)

- The media query sends `change` when the window becomes wider or narrower than `60rem`. Its `matches` has the current state.
- [`scrollY`](https://developer.mozilla.org/docs/Web/API/Window/scrollY) is the scroll position of the window. After 100 pixels, the header becomes small. An event that gives the same value changes nothing.

`readOnEvent()` returns a [`ReadonlySignal`](../signals/computed.md#types) with the result of `fn`.

## Follow two or more events

Some values change with more than one event. Give a list of names:

[Connection label](../../../../examples/connection-label/)

[`navigator.onLine`](https://developer.mozilla.org/docs/Web/API/Navigator/onLine) says if there is a network. It can be `true` without a connection to the internet.

The line in the next example follows `scroll` and `resize`, because the length of the text also depends on the width of the window:

[Reading page](../../../../examples/reading-page/)

## Read a value from the event

The value can also come from the event. There is no event for the first value, so write `event?.clientX ?? 0`. The guide has [an example with an own event](../../guide/events.md#send-an-event).

## Details

- For an element, the `document`, the `window` and a media query, TypeScript knows the event from its name, as in [`on()`](on.md). For a list, it is one of the events.
- The signal follows only the event. It does not follow a signal that `fn` reads. Use [`computed()`](../signals/computed.md) for that.
- If other code must also write the value, use [`signal()`](../signals/signal.md) with [`on()`](on.md).
- When the component leaves the page, the listeners go away. The signal keeps its last value.
- Outside a setup, nothing removes the listeners.
