---
order: 20
---

# `on()`

Listens to an event, and removes the listener when the component leaves the page.

```ts
on(target, type, handler, options)
```

## Parameters

| Parameter | Description |
|---|---|
| `target` | An element, the `document`, the `window`, a media query from [`matchMedia()`](https://developer.mozilla.org/docs/Web/API/Window/matchMedia), or another [`EventTarget`](https://developer.mozilla.org/docs/Web/API/EventTarget). |
| `type` | The name of the event, such as `'click'`. |
| `handler` | A function that gets the event. |
| `options` | Optional. The options of [`addEventListener()`](https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener), for example `{ passive: true }`. |

## Example

The setup listens to the click of the button.

[Save button](../../../../examples/save-button/)

`on()` returns a function that removes the listener earlier.

## Listen outside the component

The listener goes away with the component, also for the `window` or a media query:

[Page header](../../../../examples/page-header/)

- The events come only after a change. `update()` thus also runs one time in the setup, for the width and the scroll position at the start.
- The media query sends `change` when the window becomes wider or narrower than `60rem`. Its `matches` has the current state.
- `scrollY` is the scroll position of the window. After 100 pixels, the header becomes small.
- `passive: true` tells the browser that the handler does not stop the scroll.

## Details

- For an element, the `document`, the `window` and a media query, TypeScript knows the event from its name. A `click` gives a [`MouseEvent`](https://developer.mozilla.org/docs/Web/API/MouseEvent). All other events have the type `Event`.
- Outside a setup, nothing removes the listener. Call the function that `on()` returns.
- For many children, or for children that come later, use [`delegate()`](delegate.md).
