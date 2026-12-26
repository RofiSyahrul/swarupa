---
order: 10
---

# `bindText()`

Keeps the text of an element equal to signals.

```ts
bindText(element, fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | An element without child elements. |
| `fn` | A function that reads signals and returns a text or a number. |

## Example

The output shows the count.

[Click counter](../../../../examples/click-counter/)

`bindText()` returns a function that stops it. A component that leaves the page also stops its bindings.

## Details

- It writes only if the text is different. If the server sent the correct text, the first run changes nothing.
- The text is never HTML. A `<` in it is safe.
- For a text with a changing part, put this part in its own element: `Total: <output>24</output>`.

> **The element must not have child elements.** New text would delete them, so `bindText()` throws an error. The selector is probably incorrect.
