---
order: 30
---

# `delegate()`

Listens on one element for events in its children, also in children that come later.

```ts
delegate(root, type, selector, handler)
```

## Parameters

| Parameter | Description |
|---|---|
| `root` | The element that has the listener, or the `document`. |
| `type` | The name of the event, such as `'click'`. |
| `selector` | A [CSS selector](https://developer.mozilla.org/docs/Web/CSS/Guides/Selectors) for the children. |
| `handler` | A function that gets the event and the element that matches. |

## Example

One listener works for each tag, also for the tags that come after a click on "More tags".

[Tag list](../../../../examples/tag-list/)

`delegate()` returns a function that removes the listener. The listener also goes away with the component.

## Details

- The match is the nearest element for the selector, from the target of the event up to `root`. A click on an icon in a button thus gives the button.
- `root` itself can match too.
- The selector gives the type of the match. `'button.tag'` gives an `HTMLButtonElement`, and `'.tag'` gives an `HTMLElement`.

## Limits

- An event that does not bubble, such as `focus` or [`mouseenter`](https://developer.mozilla.org/docs/Web/API/Element/mouseenter_event), does not reach `root`. Use [`focusin`](https://developer.mozilla.org/docs/Web/API/Element/focusin_event) or [`mouseover`](https://developer.mozilla.org/docs/Web/API/Element/mouseover_event), or [`on()`](on.md) on each child.
- For the rows of [`each()`](../page/each.md), use `on()` in the setup of the row. It has the item of the row.
