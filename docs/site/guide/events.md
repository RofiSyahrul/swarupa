---
order: 30
---

# Events

A component listens to events with two functions. Both remove their listener when the component leaves the page.

- [`on()`](../api/setup/on.md) listens to one target.
- [`delegate()`](../api/setup/delegate.md) listens to many children with one listener.

## Listen to one element

[Close box](../../../examples/close-box/)

The button and the Escape key remove the box. The listener on the `document` gets each key on the page, and it goes away with the box. To see the box again, load the page again.

The target can also be the `document`, the `window` or another part of the browser that sends events. TypeScript knows that `keydown` gives a [`KeyboardEvent`](https://developer.mozilla.org/docs/Web/API/KeyboardEvent).

## Listen to many elements

`delegate()` has one listener on the list. It also works for tags that come after the setup:

[Tag list](../../../examples/tag-list/)

| Need | Use |
|---|---|
| One element, or a few that stay | `on()` |
| Many equal children, or children that other code adds | `delegate()` |
| Rows of [`each()`](lists.md) | `on()` in the setup of the row |
| An event that does not bubble, such as [`toggle`](https://developer.mozilla.org/docs/Web/API/HTMLElement/toggle_event) | `on()`, or `delegate()` with [`{ capture: true }`](../api/setup/delegate.md#listen-to-an-event-that-does-not-bubble) |
| A value that changes with an event | [`readOnEvent()`](#follow-a-value-with-an-event) |

## Follow a value with an event

Some values of the browser change with an event: the scroll position, the size of the window or a media query from [`matchMedia()`](https://developer.mozilla.org/docs/Web/API/Window/matchMedia). [`readOnEvent()`](../api/setup/read-on-event.md) makes a read-only [signal](signals.md) from such a value. It reads the value at the start, and again on each event:

[Page header](../../../examples/page-header/)

Without it, you write a signal, its first value and a listener. If other code must also write the value, this is still the correct way.

## Send an event

A component can tell other code that something happened. Use a [normal event of the browser](https://developer.mozilla.org/docs/Web/API/CustomEvent):

[Color page](../../../examples/color-page/)

- `<color-field>` sends the name of the color in `detail`. It does not know who listens.
- `<color-page>` follows the event on its own element with [`readOnEvent()`](../api/setup/read-on-event.md), and shows the color.
- TypeScript does not know the type of an own event from its name. The check with `instanceof` says that the event has a `detail`. It is also false at the start, when there is no event.

With [`bubbles: true`](https://developer.mozilla.org/docs/Web/API/Event/Event), each parent gets the event. Without it, only `<color-field>` itself gets it.

## Change the page after an event

For a small change, write to the element: `host.classList.add('saved')`. If two or more parts of the page depend on the same value, keep it in a [signal](signals.md).
