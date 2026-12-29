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

[Contact form](../../../examples/contact-form/)

- `preventDefault()` stops the browser from sending the form itself. The page thus stays open.
- `form.action` is the address from the HTML. The form thus sends its data to one place, with and without the script.
- [`response.ok`](https://developer.mozilla.org/docs/Web/API/Response/ok) is false if the server refuses the message. Write only spaces in the message to see this.
- `catch` is for a request without an answer, for example without a connection.
- `finally` permits the next try in each case. While the form sends, its button is disabled.

The example sends a real request. The server of this site checks the message, answers, and stores nothing. To use the folder in another project, write a server for the address in `action`.

[`FormData`](https://developer.mozilla.org/docs/Web/API/FormData) sends the form as `multipart/form-data`. For the same format without the script, write [`enctype="multipart/form-data"`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/form) in the HTML.

You do not need a signal for each input. `FormData` reads the values of the form. Use a signal only if another part of the page follows the input.

## Check the values

Use the [checks of the browser](https://developer.mozilla.org/docs/Web/HTML/Guides/Constraint_validation) first: `required`, `type="email"`, `min` and `pattern`. They also work without a script. For your own rule, use [`setCustomValidity()`](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/setCustomValidity):

[Password fields](../../../examples/password-fields/)

The effect runs at the start, and again each time the error changes. A text in `setCustomValidity()` makes the input incorrect. The browser shows this text when the user sends the form. The empty text `''` makes it correct again. The page also shows the text at once, because a user can see it before they send the form.

The inputs of this example have no `name`, so the form sends no password. In your form, use `method="post"`. A form without a method writes its values into the address.

The demo [Form with validation](../../../examples/booking-form/) shows each error next to its field. The browser and the server use the same rules.

## Groups of radio buttons and checkboxes

`bindInput()` does not support a group of radio buttons or checkboxes, or a `<select multiple>`. Read the data of the form at its event `change`, with [`readOnEvent()`](../api/setup/read-on-event.md). This is for a group of radio buttons:

[Size form](../../../examples/size-form/)

The event `change` goes up from each radio button to the form. One listener is thus sufficient. `readSize()` also gives the first value of the signal, from the button that the server selected.

For checkboxes and a `<select multiple>`, use `getAll('size')`. It returns an array. A [form reset](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event) sends the event `reset`, and not `change`.

## A file input

`bindInput()` writes the signal into the input, and the signal wins at the start. This cannot work for a [file input](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/input/file). For security, a script can only clear its `value`, and cannot write another one. Listen to the event `change`, and read [`files`](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/files):

[Photo form](../../../examples/photo-form/)

The button removes the selection with `input.value = ''`. This sends no event, so the script also changes the signal.
