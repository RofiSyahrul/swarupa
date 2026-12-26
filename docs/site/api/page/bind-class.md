---
order: 30
---

# `bindClass()`

Adds a class to an element or removes it, as signals say.

```ts
bindClass(element, name, fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | The element that has the class. |
| `name` | The name of one class, without a dot. |
| `fn` | A function that reads signals. The class is there if the result is `true`. |

## Example

The component has the class `is-open` while the text is visible. The CSS then shows a line.

[Info panel](../../../../examples/info-panel/)

`bindClass()` returns a function that stops it. A component that leaves the page also stops its bindings.

## Details

- The other classes of the element do not change.
- For two classes, use two calls.
- If an ARIA attribute says the same, the CSS can use it, and you need no class: `[aria-expanded="true"]`.
