---
order: 50
---

# `onVisible()`

Runs a function one time, when an element comes into view.

```ts
onVisible(element, fn, options)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | The element to watch. |
| `fn` | A function that runs one time. It gets no arguments. |
| `options` | Optional. `{ margin }` says how far the element must be in view, for example `{ margin: '0px 0px -40px 0px' }`. [Set the distance](#set-the-distance) explains it. |

## Example

Scroll to the end of the text in the box. The first line then changes.

[Seen mark](../../../../examples/seen-mark/)

`onVisible()` returns a function that cancels it. A component that leaves the page also cancels it.

## Set the distance

`margin` moves the edges of the window for this call. It has the format of [`rootMargin`](https://developer.mozilla.org/docs/Web/API/IntersectionObserver/rootMargin): the top, the right, the bottom and the left, in `px` or `%`. A negative number moves an edge to the inside.

> Needs `swarupa` 0.2 or later.

| `margin` | `fn` runs |
|---|---|
| None | At the first visible pixel |
| `'0px 0px -40px 0px'` | 40 pixels above the bottom of the window |
| `'0px 0px -50% 0px'` | At the middle of the window |
| `'200px'` | 200 pixels before the element is in view, for example to load an image |

In this example, a link gets a mark when its section reaches the middle of the window:

[Reading page](../../../../examples/reading-page/)

- At the end of the page, the browser cannot scroll more. With `-40px` at the bottom, an element in the last 40 pixels never comes into view.
- The margin moves the edges of the window only. It has no effect on the edges of a box that scrolls.
- A number without a unit, such as `'-40'`, is an error of the browser. The component then does not start, and the others continue.

## Details

- One visible pixel is sufficient. An element that is in view already also counts.
- To know also when the element leaves the view, use [`readVisible()`](read-visible.md).
- To load the code of a component at this time, see [Load a component late](../../guide/load-late.md#when-the-element-comes-into-view).
- An element with `hidden` or `display: none` is never in view.
- You can use `on()`, `effect()` and `onCleanup()` in `fn`. They stop with the component.
- In a test with happy-dom, `fn` does not run, because happy-dom has no layout. Test it in a real browser. Without [`IntersectionObserver`](https://developer.mozilla.org/docs/Web/API/IntersectionObserver), `fn` runs immediately.
