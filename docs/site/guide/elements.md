---
order: 20
---

# Elements

A setup finds the elements of its component with [CSS selectors](https://developer.mozilla.org/docs/Web/CSS/Guides/Selectors). Three functions say how many elements you expect.

| Function | No match | One match | Two or more |
|---|---|---|---|
| `get(selector)` | Error | The element | Error |
| `query(selector)` | `null` | The element | Error |
| `queryAll(selector)` | `[]` | An array | An array |

```ts
import { define } from 'swarupa';

define('user-card', ({ get, query, queryAll }) => {
  const button = get('button.save');
  const photo = query('img');
  const links = queryAll('nav a');
});
```

- Use `get()` for an element that must be there. An error is better than a component that does nothing.
- Use `query()` for an element that the server sends only sometimes.
- The functions search only inside the component, and not in `host` itself. They also find elements in a nested component. If a selector finds too many, write a longer one.
- Each call searches again.
- The three names and their results are the same as in Testing Library.
- One match can also be the incorrect element. Look at the result on the page.

## Select a good selector

Use the simplest selector that is clear:

1. A tag: `get('input')`.
2. A tag with a class: `get('button.save')`.
3. A [`data-*`](https://developer.mozilla.org/docs/Web/HTML/How_to/Use_data_attributes) attribute, if a class can change for its look: `get('[data-total]')`.

## The type of the element

TypeScript reads the type from the tag at the end of the selector:

| Selector | Type |
|---|---|
| `'button'`, `'.bar button'`, `'button.save'` | `HTMLButtonElement` |
| `'input[name="city"]'` | `HTMLInputElement` |
| `'.save'`, `'[data-total]'`, `'input, select'` | `HTMLElement` |
| `'star-rating'`, with its type in `HTMLElementTagNameMap` | [Your type](../api/setup/expose-prop.md#types) |

`get('.save').disabled` is thus an error of TypeScript. Write `get('button.save').disabled`.

## Read data from the server

[`getJson()`](../api/setup/get-json.md) reads JSON that the server put in the component:

[Week total](../../../examples/week-total/)

## Follow an attribute

Some elements change without your code. The browser opens a [`<details>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/details), for example. [`readAttr()`](../api/setup/read-attr.md) makes a signal that follows such an attribute:

[Open label](../../../examples/open-label/)

## Wait until an element is in view

[`onVisible()`](../api/setup/on-visible.md) runs a function one time, when the user scrolls to an element. Use it to load data late, or to start an animation:

[Seen mark](../../../examples/seen-mark/)

One visible pixel is sufficient. A short animation can then end before the user sees it. The option `margin` [sets the distance](../api/setup/on-visible.md#set-the-distance):

```ts
onVisible(chart, () => chart.classList.add('in'), { margin: '0px 0px -40px 0px' });
```

## Follow if an element is in view

[`readVisible()`](../api/setup/read-visible.md) makes a signal that also changes when the element leaves the view. Use it to stop a video, or to mark the current section in a menu:

[Last line](../../../examples/last-line/)
