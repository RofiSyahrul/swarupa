---
order: 10
---

# Components

A component is a [custom element](https://developer.mozilla.org/docs/Web/API/Web_components/Using_custom_elements). Its HTML comes from the server, and a setup function adds the behavior.

## Write a component

[Save button](../../../examples/save-button/)

- The name of the element needs a hyphen: `save-button`, not `savebutton`. This is a rule of HTML.
- The browser runs the setup one time for each `<save-button>` on the page. Each one has its own state.
- The setup gets the [setup context](../api/setup/define.md#the-setup-context): the element as `host`, and the functions that [find elements](elements.md) in it.
- Load each script one time. A second `define()` with the same name is an error.

The HTML must be useful before the script runs, and also without it. For example, send a list with all its rows, and a form with an `action`.

## The life of a component

1. The browser reads the HTML of the page. No component starts before that.
2. The setups run in the order of the page, so a parent is before its children if their scripts load together.
3. When an element leaves the page, its work stops: listeners, bindings, effects and lists.
4. When the element comes on the page again, its setup runs again.

An element that only moves on the page keeps its state. Steps 3 and 4 do not happen.

A component can also come later, for example in HTML from [`fetch()`](https://developer.mozilla.org/docs/Web/API/Window/fetch). Put this HTML on the page, and its components start. If a library replaces a part of the page, read [htmx and Turbo](htmx-and-turbo.md).

The code of a component can also come later. [Load a component late](load-late.md) shows how.

## Undo your own work

The functions of Swarupa undo their work themselves. For other work, such as a timer, use [`onCleanup()`](../api/setup/on-cleanup.md):

[Count-down](../../../examples/count-down/)

## Start from the HTML of the server

The server already sent the first state. Read it from the page, and do not write it a second time in the script. There are four places:

| Place | Code |
|---|---|
| A text | `Number(get('output').textContent)` |
| An input | `get('input').value` |
| A [`data-*`](https://developer.mozilla.org/docs/Web/HTML/How_to/Use_data_attributes) attribute | `host.dataset.price` for `data-price="12"` |
| JSON, for more data | [`getJson(host, 'orders')`](../api/setup/get-json.md) |

## Components that work together

A component can contain other components. There are three ways to connect them:

| Need | Use |
|---|---|
| A parent changes or reads one child. | A property, with [`exposeProp()`](../api/setup/expose-prop.md) |
| Many children need a value of a parent. | A [shared value](shared-values.md) |
| A child tells its parents that something happened. | A [`CustomEvent`](https://developer.mozilla.org/docs/Web/API/CustomEvent): `host.dispatchEvent(new CustomEvent('saved', { bubbles: true }))`, and [`on()`](../api/setup/on.md) in the parent |

Here, the form uses the property `value` of the stars:

[Star rating](../../../examples/star-rating/)

## Errors

If the setup of one component throws an error, its HTML stays on the page and the other components continue. The browser shows the error in the console. An error of `get()` or `query()` has the element, the selector and the number of matches. For an error in your own code, look at the stack trace.
