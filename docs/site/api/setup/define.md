---
order: 10
---

# `define()`

Registers a component: a [custom element](https://developer.mozilla.org/docs/Web/API/Web_components/Using_custom_elements) and its setup function.

```ts
define(tag, setup, options?)
```

## Parameters

| Parameter | Description |
|---|---|
| `tag` | The name of the custom element. The browser requires a hyphen in it. |
| `setup` | A function that adds the behavior. It gets the setup context, and runs each time the element comes on the page. |
| `options` | `{ formAssociated: true }` makes the component a [form field](../../guide/forms.md#a-component-as-a-form-field). It needs `swarupa` 0.3 or later. There are no other options. |

## Example

The button gets a mark after a click.

[Save button](../../../../examples/save-button/)

## The setup context

The setup gets an object with these parts. All selectors are [CSS selectors](../../guide/elements.md#select-a-good-selector), and they search only inside the component.

| Part | Description |
|---|---|
| `host` | The element of the component. |
| `get(selector)` | The only element that matches. It throws an error if there is none, or more than one. |
| `query(selector)` | The only element that matches, or `null`. It throws an error if there is more than one. |
| `queryAll(selector)` | An array of all elements that match, in document order. |
| `internals` | Only with `formAssociated`: the [`ElementInternals`](https://developer.mozilla.org/docs/Web/API/ElementInternals) of the component. Each run of the setup gets the same object. |

The guide [Elements](../../guide/elements.md) explains the selectors and their types.

## Types

`SetupContext<Host>` is the type of this object. Use it for a function that gets the setup context.

```ts
import { define, on, type SetupContext } from 'swarupa';

function closeWithEscape({ host }: SetupContext) {
  on(document, 'keydown', (event) => {
    if (event.key === 'Escape') host.hidden = true;
  });
}

define('info-box', (context) => {
  closeWithEscape(context);
});
```

## Details

- The setup runs in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide), not immediately. An element that only moves on the page keeps its state, and its setup does not run again.
- When the element leaves the page, Swarupa removes the listeners, bindings and effects of the setup. If the element returns later, the setup runs again.
- If a setup throws an error, the HTML stays on the page and the other components continue. The browser shows the error in the console.
- A setup returns nothing. Use [`onCleanup()`](on-cleanup.md) to undo other work.
- Do not make a setup `async`. Swarupa does not wait for it and does not handle its errors. Work after `await` has no cleanup.

## Limits

- No component starts before the browser read all the HTML of the page. On a slow page, the first component thus waits for the last part.
- Two script files can define a parent and its child at different times. Do not write a component that requires its parent to be ready first. Use a [shared value](../../guide/shared-values.md).
- If the user stops the loading of the page, WebKit starts no component.
- A setup that adds two copies of its own component blocks the page.
