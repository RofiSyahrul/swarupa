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
| Adds a row with a `data-key` | The row is on the page until the array changes. `each()` then removes it. |
| Adds a row without a `data-key` | The row stays, but the array does not have it. |
| Replaces the content of the list | The next change of the array removes all rows with a `data-key`, and adds none. |

There are two ways that work:

- **Replace the component that contains the list.** Its setup reads the new rows.
- **Do not use `each()`.** If the server makes each row, `delegate()` on the list is sufficient.

A new row of `each()` is a copy of the template, and htmx does not know it. If the row has `hx-*` attributes, call [`htmx.process(host)`](https://htmx.org/api/#process) in the setup of the row.

## Morphing

A morph keeps the elements on the page, and changes only the differences. htmx 4 has `innerMorph` and `outerMorph`. Turbo has a [page refresh](https://turbo.hotwired.dev/handbook/page_refreshes) with `morph`.

**Do not morph a component that has state.** The component does not start again. The page shows the value of the server, and the signal keeps the old one. For example, the server sends 7. If the signal has 1, the next click shows 2.

Replace the component, or exclude it from the morph:

| Library | Attribute of the component |
|---|---|
| htmx 4 | `hx-morph-skip` |
| Turbo | `data-turbo-permanent`, with an `id` |

The component then keeps its state, and does not get the new HTML.

## A bound attribute is wrong after a swap of htmx

htmx connects a new element with an old one if both have the same `id`. It does this for [CSS transitions](https://developer.mozilla.org/docs/Web/CSS/Guides/Transitions): the new element gets the old `class`, and a short time later its own one from the server. The bindings ran between these two steps, so their result is lost.

- **htmx 2** does this with `class`, `style` and the size. [`attributesToSettle`](https://htmx.org/reference/#config) has the list.
- **htmx 4** also removes each other attribute that the server did not send, such as a bound `hidden` or `aria-expanded`.

There are three solutions:

- Add `settle:0`, for example `hx-swap="outerHTML settle:0"`. There is then no time between the two steps.
- Remove the `id` of the element that has the binding.
- Send the correct first attributes from the server. They are then also correct before the script runs.

## Start from a saved page

Turbo and htmx 2 save a page when the user leaves it. They show this copy after the Back button. Turbo also shows it as a preview while a new page loads. htmx 4 saves no page, and asks the server again.

The copy has the HTML as the components changed it, and each component starts again from it:

- **A component that reads its state from a text continues with the last value.** In the preview of Turbo, it starts one more time when the page of the server comes.
- **The value of an input stays with Turbo, and not with htmx 2.** htmx 2 saves only the HTML, and the text that the user typed is not in it.
- **A list that reads its rows from the page can miss rows.** If a filter removed a row, the copy does not have it. Read the data of this list with [`getJson()`](../api/setup/get-json.md).
- **An element that the setup adds is there already.** Send it from the server with `hidden`, or look for it first:

```ts
import { define } from 'swarupa';

define('my-hint', ({ host, query }) => {
  if (query('.hint')) return;
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = 'Press Escape to close.';
  host.append(hint);
});
```

## Load the scripts

Load the file of each component in the `<head>` of the page. With Turbo Drive, a new page can have a new file in its `<head>`. Turbo then runs it one time.

Do not call `define()` in an inline script in the HTML that changes. Both libraries run this script each time, and the second `define()` with the same name is an error.

## A permanent element of Turbo

Turbo takes an element with `data-turbo-permanent` to the next page. Swarupa stops its component and starts it again, because the element leaves the page for a short time. The text and the inputs stay, but a value that is only in a signal is lost. Read the first value from the page.

In a page refresh with `morph`, the element does not leave the page, and its component continues.
