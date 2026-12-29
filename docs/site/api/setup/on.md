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
| `type` | The name of the event, such as `'click'`, or a list of names. |
| `handler` | A function that gets the event. |
| `options` | Optional. The options of [`addEventListener()`](https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener), for example `{ passive: true }`. |

## Example

The setup listens to the click of the button.

[Save button](../../../../examples/save-button/)

`on()` returns a function that removes the listener earlier. For a list, it removes all the listeners.

## Listen outside the component

The listener goes away with the component, also for the `window` or the `document`:

```ts
on(window, 'beforeprint', () => host.classList.add('is-open'));
```

To keep a value equal to the browser, such as the scroll position or a media query, use [`readOnEvent()`](read-on-event.md). It also reads the value at the start.

## Listen to two or more events

```ts
on(input, ['focus', 'blur'], ({ type }) => console.log(type));
```

The handler runs for each event of the list. With `{ once: true }`, it runs one time for each name.

> Needs `swarupa` 0.2 or later.

## Details

- For an element, the `document`, the `window` and a media query, TypeScript knows the event from its name. A `click` gives a [`MouseEvent`](https://developer.mozilla.org/docs/Web/API/MouseEvent). All other events have the type `Event`.
- Outside a setup, nothing removes the listener. Call the function that `on()` returns.
- For many children, or for children that come later, use [`delegate()`](delegate.md).
