---
order: 55
---

# `bindGroup()`

Connects a group of radio buttons or checkboxes with one signal, in both directions.

```ts
bindGroup(element, signal)
```

> Needs `swarupa` 0.3 or later.

## Parameters

| Parameter | Description |
|---|---|
| `element` | A [`<fieldset>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/fieldset) with the inputs, or a `<select multiple>`. |
| `signal` | A signal, or an object with a `value` getter and setter. Its first value decides what it connects. |

| First value | It connects | Its value |
|---|---|---|
| A text | The radio buttons in the fieldset | The `value` of the selected button. `''` means that no button is selected. |
| An array | The checkboxes in the fieldset, or the options of the select | The `value` of each selected one, in the order of the page. |

## Example

The signal starts from the checkboxes that the server selected. A button selects all of them.

[Topping form](../../../../examples/topping-form/)

`bindGroup()` returns a function that stops it. A component that leaves the page also stops its bindings.

The guide has [an example with radio buttons](../../guide/forms.md#groups-of-radio-buttons-and-checkboxes).

> **The signal wins at the start.** `signal([])` removes the selection of the user from before the script ran. Read the first value from the page.

## Details

- Each input needs a `value`. Without it, the value of a checkbox is `on`.
- Radio buttons need the same `name`. The browser then permits only one selected button.
- To change the array, give the signal a new one: `toppings.value = [...toppings.value, 'Onions']`.
- A [form reset](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event) also changes the signal.
- A checkbox or an option can come later, for example from [`each()`](each.md). It then shows the signal.
- The setter of an object can refuse a choice. The group then shows the value of the signal again.
- For one checkbox, or a `<select>` with one selection, use [`bindInput()`](bind-input.md).

## Limits

- After a change by the user, the signal has only the values on the page. Before that, it keeps a value without a checkbox. The form also sends only the checkboxes on the page.
- Two groups of radio buttons need two fieldsets, and so do two groups of checkboxes. Other inputs can be in the same fieldset.
- It does not see code that writes `input.checked`, or a new `value` attribute of an input that is on the page. Write the signal.
- [`flush()`](../signals/flush.md) does not wait for a form reset or for new checkboxes.
- Call it when the element is on the page. It does not see a form reset without that.
