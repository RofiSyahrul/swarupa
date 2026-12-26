---
order: 50
---

# `onVisible()`

Runs a function one time, when an element comes into view.

```ts
onVisible(element, fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | The element to watch. |
| `fn` | A function that runs one time. It gets no arguments. |

## Example

Scroll to the end of the text in the box. The first line then changes.

[Seen mark](../../../../examples/seen-mark/)

`onVisible()` returns a function that cancels it. A component that leaves the page also cancels it.

## Details

- One visible pixel is sufficient. An element that is in view already also counts.
- An element with `hidden` or `display: none` is never in view.
- You can use `on()`, `effect()` and `onCleanup()` in `fn`. They stop with the component.
- In a test with happy-dom, `fn` does not run, because happy-dom has no layout. Test it in a real browser. Without [`IntersectionObserver`](https://developer.mozilla.org/docs/Web/API/IntersectionObserver), `fn` runs immediately.
