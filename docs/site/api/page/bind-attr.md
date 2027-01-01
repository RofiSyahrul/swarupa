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

| Result | Most attributes | Attributes with `"true"` and `"false"` |
|---|---|---|
| A text or a number | It has this value. | It has this value. |
| `true` | It is there, and empty: `hidden=""`. | `aria-expanded="true"` |
| `false` | It is not there. | `aria-expanded="false"` |
| `null` | It is not there. | It is not there. |

The last column is for each name that starts with `aria-`, and for [`draggable`](https://developer.mozilla.org/docs/Web/HTML/Reference/Global_attributes/draggable), [`spellcheck`](https://developer.mozilla.org/docs/Web/HTML/Reference/Global_attributes/spellcheck) and [`contenteditable`](https://developer.mozilla.org/docs/Web/HTML/Reference/Global_attributes/contenteditable). For them, `"false"` is not the same as no attribute.

The last column needs `swarupa` 0.2 or later. With 0.1, write `String(isOpen.value)` for these attributes.

> **Return `null` to remove an ARIA attribute.** Write `hasError.value ? 'email-error' : null` for `aria-describedby`. With `hasError.value && 'email-error'`, the attribute gets the text `"false"`.

## Details

- `disabled`, `hidden`, `required` and `href` are attributes. Use `bindAttr()` for them.
- If a different attribute needs the text `"false"`, such as `data-open="false"`, write `String(isOpen.value)`.
- For `value` and `checked` of an input, use [`bindInput()`](bind-input.md). Their attributes are only the values at the start.
- On a page with [Trusted Types](../../more/limits.md#security-rules-of-the-page), it cannot write some attributes, such as `onclick` or `srcdoc`. For an event, use [`on()`](../setup/on.md).
- For one class, use [`bindClass()`](bind-class.md). `bindAttr(element, 'class', …)` replaces all classes.
