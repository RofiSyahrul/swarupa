---
order: 55
---

# `readVisible()`

Makes a read-only signal that is `true` while an element is in view.

```ts
readVisible(element, options)
```

> Needs `swarupa` 0.2 or later.

## Parameters

| Parameter | Description |
|---|---|
| `element` | The element to watch. |
| `options` | Optional. `{ margin }` says how far the element must be in view, for example `{ margin: '0px 0px -40px 0px' }`. [`onVisible()`](on-visible.md#set-the-distance) explains it. |

## Example

The text follows the last line of the box. Scroll down, and up again.

[Last line](../../../../examples/last-line/)

`readVisible()` returns a [`ReadonlySignal`](../signals/computed.md#types) with a boolean.

## Mark the current section

With `'-50% 0px'`, only the middle line of the window stays. The section on this line is the one that the user reads now. The links in this example follow it with [`aria-current`](https://developer.mozilla.org/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current):

[Reading page](../../../../examples/reading-page/)

Keep a gap of one pixel between the sections. Without it, the line can touch two of them, and both are then in view.

## Details

- One visible pixel is sufficient. An element with `hidden` or `display: none` is never in view.
- To run a function only one time, use [`onVisible()`](on-visible.md).
- When the component leaves the page, the signal keeps its last value.
- Without [`IntersectionObserver`](https://developer.mozilla.org/docs/Web/API/IntersectionObserver), the signal is always `true`.

## Limits

- The browser gives its first answer a moment after the setup. Until then, the signal is `false`, also for an element that is in view. If you show something while the signal is `false`, it can appear for a moment. A delay does not always prevent this, because the answer can take longer on a busy computer. To get the correct value immediately, read the position with [`getBoundingClientRect()`](https://developer.mozilla.org/docs/Web/API/Element/getBoundingClientRect) in [`readOnEvent()`](read-on-event.md), on `scroll` and `resize` of the window. This value does not follow a change of the layout without one of these events.
- [`flush()`](../signals/flush.md) does not wait for the browser.
- In a test with happy-dom, the signal stays `false`, because happy-dom has no layout. Test it in a real browser.
- Outside a setup, nothing stops the signal.
