---
order: 10
---

# `define()`

Registers a component: a custom element and its setup function.

```ts
define(tag, setup)
```

## Parameters

- `tag` is the name of the custom element. The browser requires a hyphen in it.
- `setup` is a function that adds the behavior. It runs each time the element comes on the page.

## The setup context

The setup gets an object with these parts:

- `host` is the element of the component.
- `get(selector)` returns the only element that matches. It throws an error if there is none, or more than one.
- `query(selector)` returns the only element that matches, or `null`.
- `queryAll(selector)` returns an array of all elements that match.

## Example

The button gets a mark after a click.

[Save button](../../../../examples/save-button/)

## Details

- The setup waits for a microtask. An element that only moves on the page keeps its state.
- If a setup throws an error, the HTML stays on the page and the other components continue.

[Getting started](../../start/getting-started.md) explains each step of this component.
