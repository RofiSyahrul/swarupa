---
order: 20
---

# `bindAttr()`

Keeps an attribute of an element equal to signals.

```ts
bindAttr(element, name, fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | The element that has the attribute. |
| `name` | The name of the attribute, such as `'hidden'`. |
| `fn` | A function that reads signals and returns the value. |

## Example

The button has [`aria-expanded`](https://developer.mozilla.org/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded), and the text has `hidden`. Both follow one signal.

[Info panel](../../../../examples/info-panel/)

`bindAttr()` returns a function that stops it. A component that leaves the page also stops its bindings.

## The result of the function

| Result | Attribute |
|---|---|
| A text or a number | It has this value. |
| `true` | It is there, and empty: `hidden=""`. |
| `false` or `null` | It is not there. |

> **Give ARIA attributes a text.** `aria-expanded="false"` is not the same as no attribute. Write `String(isOpen.value)`, and not `isOpen.value`.

## Details

- `disabled`, `hidden`, `required` and `href` are attributes. Use `bindAttr()` for them.
- For `value` and `checked` of an input, use [`bindInput()`](bind-input.md). Their attributes are only the values at the start.
- For one class, use [`bindClass()`](bind-class.md). `bindAttr(element, 'class', …)` replaces all classes.
