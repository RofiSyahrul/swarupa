---
order: 70
---

# `readAttr()`

Makes a read-only signal that follows an attribute of an element.

```ts
readAttr(element, name)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | An element. It can be the host, or an element inside or outside the component. |
| `name` | The name of the attribute, such as `'open'`. |

## Example

The browser changes the attribute `open` of the [`<details>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/details). The text follows it.

[Open label](../../../../examples/open-label/)

`readAttr()` returns a [`ReadonlySignal`](../signals/computed.md#types) with the text of the attribute, or `null` without the attribute.

## Details

- An attribute without a value, such as `open`, gives the empty text `''`. Compare `.value` with `null`. The signal itself is an object, so `if (open)` is always true.
- The signal follows a change by all code: the browser, your script or another library.
- To write an attribute, use [`bindAttr()`](../page/bind-attr.md).
- When the component leaves the page, the signal keeps its last value.

## Limits

- The browser reports a change in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide). [`flush()`](../signals/flush.md) does not wait for it.
- Do not write a new value to the same attribute in an effect that follows it. This is an endless loop. Swarupa stops it after 10,000 runs, with an error.
- Outside a setup, nothing stops the signal. It lives as long as the element.
