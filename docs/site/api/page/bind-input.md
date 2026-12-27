---
order: 50
---

# `bindInput()`

Connects a form input with a signal, in both directions.

```ts
bindInput(element, property, signal)
```

## Parameters

| Parameter | Description |
|---|---|
| `element` | An `<input>`, a `<textarea>` or a `<select>`. |
| `property` | The property to connect: `'value'`, [`'valueAsNumber'`](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/valueAsNumber) or `'checked'`. |
| `signal` | A signal, or an object with a `value` getter and setter. |

## Example

Start the signal from the value of the server. The text of the user then stays.

[Name field](../../../../examples/name-field/)

`bindInput()` returns a function that stops it. A component that leaves the page also stops its bindings.

> **The signal wins at the start.** `signal('')` deletes the text that the user typed before the script ran. Write `signal(input.value)`.

## Change the value before the signal gets it

`signal` can be an object with a getter and a setter. This one changes the text to capital letters:

```ts
import { bindInput, define, signal } from 'swarupa';

define('code-field', ({ get }) => {
  const input = get('input');
  const code = signal(input.value.toUpperCase());
  bindInput(input, 'value', {
    get value() {
      return code.value;
    },
    set value(text) {
      code.value = text.toUpperCase();
    },
  });
});
```

The input shows the changed value at the event `change`: when the user leaves the input or presses Enter. The cursor thus stays in its place while the user types.

## Details

- `valueAsNumber` gives a number. An empty number input gives [`NaN`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/NaN).
- `checked` is for one checkbox.
- A [form reset](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event) also changes the signal.
- A `<select>` can get its options later, for example from [`each()`](each.md). If the option of the signal goes away, the select has no selection.
- If the browser refuses a value, the signal keeps it. An example is 500 in a range with a maximum of 100.

## Limits

- It does not support groups of radio buttons or checkboxes, and no `<select multiple>`. Use [`on()`](../setup/on.md) with the event `change`, as in [this example](../../guide/forms.md#groups-of-radio-buttons-and-checkboxes).
- It does not support a file input, because a script can only clear its `value`. The guide has [an example with `on()`](../../guide/forms.md#a-file-input).
- It does not see code that writes `input.value`. Write the signal.
- Code that simulates a user must send an `input` event. After only a `change` event, the input shows the signal again.
- [`flush()`](../signals/flush.md) does not wait for a form reset or for new options.
- Call it when the input is on the page. It does not see a form reset without that, or after a move into another [shadow root](https://developer.mozilla.org/docs/Web/API/ShadowRoot).
