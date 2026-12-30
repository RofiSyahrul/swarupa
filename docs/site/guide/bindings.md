---
order: 50
---

# Bindings

A binding keeps one part of the page equal to signals. You say what the page must show, and not when to change it.

| Function | It keeps |
|---|---|
| [`bindText(element, fn)`](../api/page/bind-text.md) | The text of an element |
| [`bindAttr(element, name, fn)`](../api/page/bind-attr.md) | An attribute, such as `hidden` or [`aria-expanded`](https://developer.mozilla.org/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded) |
| [`bindClass(element, name, fn)`](../api/page/bind-class.md) | One class |
| [`bindStyle(element, name, fn)`](../api/page/bind-style.md) | A style or a [CSS variable](https://developer.mozilla.org/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties) |
| [`bindInput(element, property, signal)`](../api/page/bind-input.md) | The value of a form input, in both directions |
| [`bindGroup(element, signal)`](../api/page/bind-group.md) | The value of a group of radio buttons or checkboxes, in both directions |
| [`each(list, items, key, setup)`](../api/page/each.md) | The rows of a list |

In the first four, `fn` is a function that reads signals. Write `() => count.value`, and not `count.value`. The binding calls it again after each change.

## Attributes and classes

One signal says if the text is open. Three bindings follow it:

[Info panel](../../../examples/info-panel/)

- `bindAttr()` removes the attribute for `false` and `null`. This is correct for `hidden` and `disabled`.
- In an ARIA attribute, `false` is the text `"false"`, because a screen reader needs it. Only `null` removes this attribute. [Three other attributes](../api/page/bind-attr.md#the-result-of-the-function) do the same. This needs `swarupa` 0.2 or later.

## Styles

A CSS variable connects a number with the CSS:

[Volume slider](../../../examples/volume-slider/)

## The first run

A binding also runs one time at the start. If the server sent the correct state, the user sees no change. The server and the first value of the signal must thus agree. The best way is to [read the value from the page](components.md#start-from-the-html-of-the-server). For a price or a date, use the same format on the server and in the script, for example `total.value.toFixed(2)`.

## Several bindings

- Use one binding for each part. A change then writes only the parts that are different.
- A binding stops with its component. You do not need the function that it returns, unless you want to stop it earlier.
- Do not write to the same text or attribute with other code. The binding does not see this, and writes its own value after the next change.
