---
order: 30
---

# `delegate()`

Listens on one element for events in its children, also in children that come later.

```ts
delegate(root, type, selector, handler, options)
```

## Parameters

| Parameter | Description |
|---|---|
| `root` | The element that has the listener, or the `document`. |
| `type` | The name of the event, such as `'click'`, or a list of names. |
| `selector` | A [CSS selector](../../guide/elements.md#select-a-good-selector) for the children. |
| `handler` | A function that gets the event and the element that matches. |
| `options` | Optional. The options of [`addEventListener()`](https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener) without `once`, for example `{ capture: true }`. |

## Example

One listener works for each tag, also for the tags that come after a click on "More tags".

[Tag list](../../../../examples/tag-list/)

`delegate()` returns a function that removes the listener. The listener also goes away with the component.

## Listen to an event that does not bubble

An event such as [`toggle`](https://developer.mozilla.org/docs/Web/API/HTMLElement/toggle_event), `focus` or [`play`](https://developer.mozilla.org/docs/Web/API/HTMLMediaElement/play_event) does not go up to `root`. With `capture`, `root` gets it on its way down to the element:

[Question list](../../../../examples/question-list/)

> `options` and a list of names need `swarupa` 0.2 or later.

## Details

- The match is the nearest element for the selector, from the target of the event up to `root`. A click on an icon in a button thus gives the button.
- `root` itself can match too.
- The selector gives the type of the match. `'button.tag'` gives an `HTMLButtonElement`, and `'.tag'` gives an `HTMLElement`.

## Limits

- Without `capture`, an event that does not bubble does not reach `root`. For the focus, you can also use [`focusin`](https://developer.mozilla.org/docs/Web/API/Element/focusin_event).
- [`mouseenter`](https://developer.mozilla.org/docs/Web/API/Element/mouseenter_event) comes for each element that the mouse enters, also in the child. Use [`on()`](on.md) on each child.
- The type does not permit `once`. An event without a match would remove the listener.
- For the rows of [`each()`](../page/each.md), use `on()` in the setup of the row. It has the item of the row.
