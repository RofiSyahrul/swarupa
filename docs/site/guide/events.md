---
order: 30
---

# Events

A component listens to events with two functions. Both remove their listener when the component leaves the page.

- [`on()`](../api/setup/on.md) listens to one target.
- [`delegate()`](../api/setup/delegate.md) listens to many children with one listener.

## Listen to one element

```ts
import { define, on } from 'swarupa';

define('close-box', ({ host, get }) => {
  on(get('button.close'), 'click', () => host.remove());
  on(document, 'keydown', (event) => {
    if (event.key === 'Escape') host.remove();
  });
});
```

The target can also be the `document`, the `window` or a media query from [`matchMedia()`](https://developer.mozilla.org/docs/Web/API/Window/matchMedia). TypeScript knows that `keydown` gives a [`KeyboardEvent`](https://developer.mozilla.org/docs/Web/API/KeyboardEvent).

## Listen to many elements

`delegate()` has one listener on the list. It also works for tags that come after the setup:

[Tag list](../../../examples/tag-list/)

| Need | Use |
|---|---|
| One element, or a few that stay | `on()` |
| Many equal children, or children that other code adds | `delegate()` |
| Rows of [`each()`](lists.md) | `on()` in the setup of the row |
| An event that does not bubble, such as `focus` | `on()`, or `delegate()` with [`focusin`](https://developer.mozilla.org/docs/Web/API/Element/focusin_event) |

## Send an event

A component can tell other code that something happened. Use a [normal event of the browser](https://developer.mozilla.org/docs/Web/API/CustomEvent):

```ts
import { define, on } from 'swarupa';

define('color-field', ({ host, get }) => {
  on(get('button'), 'click', () => {
    host.dispatchEvent(new CustomEvent('color-select', { bubbles: true, detail: 'red' }));
  });
});

define('color-page', ({ host }) => {
  on(host, 'color-select', (event) => {
    if (event instanceof CustomEvent) console.log(event.detail);
  });
});
```

With [`bubbles: true`](https://developer.mozilla.org/docs/Web/API/Event/Event), each parent gets the event.

## Change the page after an event

For a small change, write to the element: `host.classList.add('saved')`. If two or more parts of the page depend on the same value, keep it in a [signal](signals.md).
