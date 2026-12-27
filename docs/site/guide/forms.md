---
order: 60
---

# Forms

`bindInput()` connects a form input with a signal, in both directions. The server sends the first value.

[Name field](../../../examples/name-field/)

The important line is `signal(input.value)`. It starts the signal from the value of the server.

> **Never start with `signal('')`.** The signal wins at the start. It then deletes the value of the server, and a text that the user typed before the script ran.

## The property for each input

| Input | Property | Type of the signal |
|---|---|---|
| Text, email, date, `<textarea>`, `<select>` | `'value'` | `string` |
| `type="number"`, `type="range"` | [`'valueAsNumber'`](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/valueAsNumber) | `number` |
| One checkbox | `'checked'` | `boolean` |

An empty number input gives [`NaN`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/NaN). Write `quantity.value || 0` in a calculation. The user can also type a number below `min`, so check it before you use it: `Math.max(0, quantity.value || 0)`.

Do not use [`bindAttr()`](../api/page/bind-attr.md) with `value` or `checked` of an input that the user changes. These attributes are only the values at the start.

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

[`FormData`](https://developer.mozilla.org/docs/Web/API/FormData) sends the form as `multipart/form-data`. For the same format without the script, write [`enctype="multipart/form-data"`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/form) in the HTML.

You do not need a signal for each input. `FormData` reads the values of the form. Use a signal only if another part of the page follows the input.

## Check the values

Use the [checks of the browser](https://developer.mozilla.org/docs/Web/HTML/Guides/Constraint_validation) first: `required`, `type="email"`, `min` and `pattern`. They also work without a script. For your own rule, use [`setCustomValidity()`](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/setCustomValidity):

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

The demo [Form with validation](../../../examples/booking-form/) shows each error next to its field. The browser and the server use the same rules.

## Groups of radio buttons and checkboxes

`bindInput()` does not support a group of radio buttons or checkboxes, or a `<select multiple>`. Listen to the event `change` of the form, and read its data. This is for a group of radio buttons:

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

For checkboxes and a `<select multiple>`, use `getAll('size')`. It returns an array. A [form reset](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event) sends the event `reset`, and not `change`.

## A file input

`bindInput()` writes the signal into the input, and the signal wins at the start. This cannot work for a [file input](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/input/file). For security, a script can only clear its `value`, and cannot write another one. Listen to the event `change`, and read [`files`](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/files):

```html
<photo-form>
  <form>
    <label>Photo <input type="file" name="photo" /></label>
    <output></output>
  </form>
</photo-form>
```

```ts
import { bindText, define, on, signal } from 'swarupa';

define('photo-form', ({ get }) => {
  const input = get('input[type="file"]');
  const readPhoto = () => input.files?.[0];
  const photo = signal(readPhoto());
  on(input, 'change', () => {
    photo.value = readPhoto();
  });
  bindText(get('output'), () => photo.value?.name ?? 'No photo');
});
```

To remove the selection, write `input.value = ''`. This sends no event, so also change the signal.
