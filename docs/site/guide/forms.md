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

[`bindGroup()`](../api/page/bind-group.md) connects a full group with one signal. Put the group in a [`<fieldset>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/fieldset). Its `<legend>` is the name of the group for a screen reader.

For radio buttons, the signal has a text: the `value` of the selected button, or `''`.

[Size form](../../../examples/size-form/)

For checkboxes, the signal has an array with each selected `value`:

[Topping form](../../../examples/topping-form/)

The first value of the signal decides which inputs it connects. Read it from the page, as the examples do. For a `<select multiple>`, use an array too, and give `bindGroup()` the select.

## A file input

`bindInput()` writes the signal into the input, and the signal wins at the start. This cannot work for a [file input](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/input/file). For security, a script can only clear its `value`, and cannot write another one. Listen to the event `change`, and read [`files`](https://developer.mozilla.org/docs/Web/API/HTMLInputElement/files):

[Photo form](../../../examples/photo-form/)

The button removes the selection with `input.value = ''`. This sends no event, so the script also changes the signal.

## A component as a form field

In most cases, put a real input in the component. The form then also works without JavaScript. For example, stars for a rating can be radio buttons with a different style.

Some values have no input in HTML, such as a list of tags. The option `formAssociated` makes the component a form field:

[Tag field](../../../examples/tag-field/)

> Needs `swarupa` 0.3 or later.

The component gets the `name`, as an input does. Its setup gets `internals`, the [`ElementInternals`](https://developer.mozilla.org/docs/Web/API/ElementInternals) of the component:

- [`setFormValue()`](https://developer.mozilla.org/docs/Web/API/ElementInternals/setFormValue) gives the value to the form. Write it in an effect, so that it follows the signal. With `null`, the form sends nothing.
- [`setValidity()`](https://developer.mozilla.org/docs/Web/API/ElementInternals/setValidity) says what is wrong. The form then does not send. The browser shows the text next to the element in the third argument, and gives it the focus. This element must be in the component and accept the focus.
- `internals.form` is the form around the component, or `null`.

**A form reset.** Listen to [`reset`](https://developer.mozilla.org/docs/Web/API/HTMLFormElement/reset_event) on the document, as the example does. The component can then also move to another form. Write the first value into the signal, but only for its own form.

**Disable the component.** Put it in a `<fieldset disabled>`. The form then does not send or check it. The browser also disables all inputs and buttons in it. The attribute `disabled` on the component itself does not disable the inputs and buttons inside.

The browsers have three more limits:

- After the Back button, the browser can restore the text of an input, but not the value of the component. It starts with the value from the server.
- Firefox shows the message until the element in the third argument gets the event `input`, or loses the focus. It can cover a button. A text input closes it when the user types. For a component with only buttons, send this event to the button after a click.
- Firefox also writes an error in the console, which says that the component is not focusable. You can ignore it if the element in the third argument gets the focus.
