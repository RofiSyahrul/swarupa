---
order: 40
---

# `bindStyle()`

Keeps a style or a [CSS variable](https://developer.mozilla.org/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties) of an element equal to signals.

```ts
bindStyle(element, name, fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | An HTML, SVG or MathML element. |
| `name` | The name as in CSS: `'background-color'` or `'--volume'`. |
| `fn` | A function that reads signals and returns the value, with its unit. |

## Example

The slider changes the CSS variable `--volume`. The CSS uses it for the width of the bar.

[Volume slider](../../../../examples/volume-slider/)

`bindStyle()` returns a function that stops it. A component that leaves the page also stops its bindings.

## Details

- Write the unit: `` `${width.value}px` ``.
- The empty text `''` removes the style.
- A CSS variable is often better than a style. The CSS then decides what changes.
- A strict [Content-Security-Policy](https://developer.mozilla.org/docs/Web/HTTP/Guides/CSP) permits it. It forbids the attribute `style`, also through [`bindAttr()`](bind-attr.md).
- For a fixed set of forms, use [`bindClass()`](bind-class.md).
