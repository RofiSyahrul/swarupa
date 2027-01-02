---
order: 87
---

# htmx and Turbo

[htmx](https://htmx.org/) and [Turbo](https://turbo.hotwired.dev/) replace a part of the page with new HTML from the server. Swarupa works together with both. A new component starts itself, and a component that goes away stops.

There is one rule: **a component does not see that other code changes its content.** Its listeners and bindings stay on the old elements, and there is no error. This page shows how to write a component for this.

Browser tests prove each case on this page. They use htmx 2.0.11, htmx 4.0.2 and Turbo 8.0.23.

## Replace the full component

This is the simplest way. The server sends the component with its element, and not only its content:

```html
<button hx-get="/cart" hx-target="#cart" hx-swap="outerHTML">Update</button>

<my-cart id="cart">
  <button class="add">Add</button>
  <output>2</output>
</my-cart>
```

With Turbo, put the component in a [`<turbo-frame>`](https://turbo.hotwired.dev/handbook/frames), or send a [Turbo Stream](https://turbo.hotwired.dev/handbook/streams) with the action `replace`.

The old component stops, and the new one starts from its HTML. A value that was only in a signal is then lost. If it must stay, use the next way.

## Keep the component, and replace a part inside it

The parent has the state, and stays on the page. Only an element inside it changes:

```html
<my-order>
  <button hx-get="/menu" hx-target="#menu">Show the next menu</button>
  <div id="menu">
    <button class="add">Add the soup</button>
    <my-amount>0</my-amount>
  </div>
</my-order>
```

```ts
import {
  bindText,
  define,
  delegate,
  readFromParent,
  shareWithChildren,
  signal,
  type Token,
} from 'swarupa';

const amount: Token<number> = Symbol('amount');

define('my-order', ({ host }) => {
  const count = signal(0);
  shareWithChildren(host, amount, () => count.value);
  delegate(host, 'click', 'button.add', () => {
    count.value++;
  });
});

define('my-amount', ({ host }) => {
  const shared = readFromParent(host, amount);
  bindText(host, () => shared.value ?? '');
});
```

- **Listen with [`delegate()`](../api/setup/delegate.md) on the parent.** It also works for buttons that come later.
- **Put each binding in a small component inside the part.** The new one starts itself, and reads the [shared value](shared-values.md) of the parent.
- **In the setup of the parent, do not use `get()` for an element of the part.** The element goes away with the next answer.

With Turbo, the part is a `<turbo-frame id="menu">` in the component.

## Lists

[`each()`](../api/page/each.md) controls the rows of its list. Other code must not change them:

| Other code | Result |
|---|---|
| Adds a row to the list | The row is on the page until the array changes. `each()` then removes it. |
| Replaces the content of the list | The next change of the array removes all rows. |

There are two ways that work:

- **Replace the component that contains the list.** Its setup reads the new rows.
- **Do not use `each()`.** If the server makes each row, `delegate()` on the list is sufficient.

A new row of `each()` is a copy of the template, and htmx does not know it. If the row has `hx-*` attributes, call [`htmx.process(host)`](https://htmx.org/api/#process) in the setup of the row. Turbo needs no call.

## Morphing

A morph keeps the elements on the page, and changes only the differences. htmx 4 has `innerMorph` and `outerMorph`. Turbo has a [page refresh](https://turbo.hotwired.dev/handbook/page_refreshes) with `morph`.

**Do not morph a component that has state.** The component does not start again. The page shows the value of the server, and the signal keeps the old one. For example, the server sends 7. If the signal has 1, the next click shows 2.

Replace the component, or exclude it from the morph:

| Library | Attribute of the component |
|---|---|
| htmx 4 | `hx-morph-skip` |
| Turbo | `data-turbo-permanent`, with an `id` |

The component then keeps its state, and does not get the new HTML.

## htmx

### A bound attribute is wrong after the swap

htmx connects a new element with an old one if both have the same `id`. It does this for CSS transitions: the new element gets the old `class`, and a short time later its own one from the server. The bindings ran between these two steps, so their result is lost.

- **htmx 2** does this with `class`, `style`, `width` and `height`.
- **htmx 4** also removes each other attribute that the server did not send, such as a bound `hidden` or `aria-expanded`.

There are three solutions:

- Add `settle:0`, for example `hx-swap="outerHTML settle:0"`. There is then no time between the two steps.
- Remove the `id` of the element that has the binding.
- Send the correct first attributes from the server. They are then also correct before the script runs.

### The Back button

With `hx-push-url`, htmx 2 saves the page as the user left it, and htmx 4 asks the server again. The components start in both cases. For htmx 2, read [Start from a saved page](#start-from-a-saved-page).

## Turbo

### Load the scripts

Load the file of each component in the `<head>`. Turbo Drive runs this file one time, also if only the next page has it.

Do not call `define()` in an inline script in the `<body>`. Turbo runs this script at each visit, and the second `define()` with the same name is an error.

### Start from a saved page

Turbo saves a page when the user leaves it. It shows this copy after the Back button, and as a preview while a new page loads. The copy has the HTML as the components changed it, and each component starts again from it:

- **A component that reads its state from the page continues with the last value.** In the preview, it starts one more time when the page of the server comes.
- **A list that reads its rows from the page can miss rows.** If a filter removed a row, the copy does not have it. Read the data of this list with [`getJson()`](../api/setup/get-json.md).
- **An element that the setup adds is there two times.** Send it from the server with `hidden`, or remove it before Turbo saves the page:

```ts
import { define, on } from 'swarupa';

define('my-hint', ({ host }) => {
  const hint = document.createElement('p');
  hint.textContent = 'Press Escape to close.';
  host.append(hint);
  on(document, 'turbo:before-cache', () => hint.remove());
});
```

### A permanent element

Turbo takes an element with `data-turbo-permanent` to the next page. Swarupa stops its component and starts it again, because the element leaves the page for a short time. The text and the inputs stay, but a value that is only in a signal is lost. Read the first value from the page.

In a page refresh with `morph`, the element does not leave the page, and its component continues.
