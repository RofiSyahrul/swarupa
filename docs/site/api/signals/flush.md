---
order: 50
---

# `flush()`

Runs all waiting work now: setups, cleanups and effects.

```ts
flush()
```

## Example

The handler opens the panel, and then measures its height.

[Growing panel](../../../../examples/grow-panel/)

## When to use it

Swarupa collects changes, and updates the page in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide). The browser paints after that, so the user never sees an old page. You need `flush()` only in two cases:

- **You measure or focus an element after a change.** Without `flush()`, the element has its old form.
- **You check the page in a test.** `mount()` and `cleanup()` of [`swarupa-testing`](../../guide/tests.md) call it for you.

## Details

- It continues until no work waits, also if this work starts more work.
- A call in a setup, an effect, a computed value or a cleanup is an error. Their own work is not complete there. Call it in an event handler.

## Limits

- While the browser loads the HTML, components do not start. `flush()` then runs only the effects.
- It does not wait for work of the browser: a change of an attribute for [`readAttr()`](../setup/read-attr.md), an element that comes into view for [`readVisible()`](../setup/read-visible.md), or a [form reset](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event) for [`bindInput()`](../page/bind-input.md).
