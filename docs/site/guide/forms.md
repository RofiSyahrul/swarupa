---
order: 60
---

# Forms

`bindInput()` connects a form input with a signal, in both directions. The server sends the first value.

[Name field](../../../examples/name-field/)

The important line is `signal(input.value)`. It starts the signal from the value of the server.

> **Never start with `signal('')`.** The signal wins at the start. It would delete the value of the server, and a text that the user typed before the script ran.

## The property for each input

| Input | Property | Type of the signal |
|---|---|---|
| Text, email, date, `<textarea>`, `<select>` | `'value'` | `string` |
| `type="number"`, `type="range"` | `'valueAsNumber'` | `number` |
| One checkbox | `'checked'` | `boolean` |

An empty number input gives `NaN`. Write `quantity.value || 0` in a calculation.

Do not use [`bindAttr()`](../api/page/bind-attr.md) with `value` or `checked`. These attributes are only the values at the start.

## Send the form

Let the form work without the script: give it an `action`, a `method` and a `name` for each input. Then improve it:

```ts
import { bindAttr, bindText, define, on, signal } from 'swarupa';

define('contact-form', ({ get }) => {
  const form = get('form');
  const message = signal('');
  const isSending = signal(false);
  bindText(get('output'), () => message.value);
  bindAttr(get('button'), 'disabled', () => isSending.value);

  on(form, 'submit', async (event) => {
    event.preventDefault();
    isSending.value = true;
    try {
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      message.value = response.ok ? 'Sent.' : 'The server refused the message.';
    } catch {
      message.value = 'There is no connection. Try again.';
    } finally {
      isSending.value = false;
    }
  });
});
```

You do not need a signal for each input. `FormData` reads the values of the form. Use a signal only if another part of the page follows the input.

## Check the values

Use the checks of the browser first: `required`, `type="email"`, `min` and `pattern`. They also work without a script. For your own rule, use `setCustomValidity()`:

```ts
import { bindInput, define, effect, signal } from 'swarupa';

define('password-fields', ({ get }) => {
  const first = get('input.first');
  const second = get('input.second');
  const password = signal(first.value);
  const repeated = signal(second.value);
  bindInput(first, 'value', password);
  bindInput(second, 'value', repeated);
  effect(() => {
    const isSame = password.value === repeated.value;
    second.setCustomValidity(isSame ? '' : 'The two passwords are different.');
  });
});
```

## Radio buttons and files

`bindInput()` does not support a group of radio buttons or checkboxes, a `<select multiple>` or a file input. Listen to the event `change` of the form, and read its data:

```ts
import { define, on, signal } from 'swarupa';

define('size-form', ({ get }) => {
  const form = get('form');
  const readSize = () => String(new FormData(form).get('size') ?? '');
  const size = signal(readSize());
  on(form, 'change', () => {
    size.value = readSize();
  });
});
```
