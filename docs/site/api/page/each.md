---
order: 60
---

# `each()`

Keeps the rows of a list equal to an array.

```ts
each(list, items, key, setup)
```

## Parameters

| Parameter | Description |
|---|---|
| `list` | The element that contains the rows, such as a `<ul>` or a `<tbody>`. |
| `items` | A function that reads signals and returns the array. |
| `key` | A function that gets an item and returns its key: a text or a number that no other item has. `1` and `'1'` are the same key. |
| `setup` | A function that adds the behavior of one row. It gets the setup context of the row, and a signal with its item. |

## Example

The server sends two tasks. The user can add and remove tasks.

[Task list](../../../../examples/task-list/)

`each()` returns nothing. It stops when the component leaves the page.

## The HTML

```html
<ul>
  <template>
    <li><span class="name"></span></li>
  </template>
  <li data-key="1"><span class="name">Drill</span></li>
</ul>
```

- The list needs one [`<template>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/template) with one element: the markup of a row. Put it first in the list.
- Each row from the server needs a `data-key` with its key.
- `each()` removes a row from the server whose key is not in the array.

## The setup of a row

- The first argument has `host`, `get()`, `query()` and `queryAll()`. Here `host` is the row, and the functions search only in this row.
- The second argument is a [`ReadonlySignal`](../signals/computed.md#types) with the item. Read `item.value` in a binding or an event handler, because the item can change.
- The setup runs one time for each row. Its listeners and bindings stop when the row goes away.

## Details

- A row with the same key keeps its element and its state when it moves. In most browsers, it also keeps the focus.
- Two items with the same key are an error, and a list without a `<template>` too.
- A row can contain a list with its own `<template>`.
- If the setup of one row throws an error, the other rows continue.
- To change the items, give the signal a new array. The guide [Lists](../../guide/lists.md) shows each change.

## Limits

- Some browsers do not have [`moveBefore()`](https://developer.mozilla.org/docs/Web/API/Element/moveBefore), for example Safari 26. There, a row that moves loses the focus.
- Chrome and Edge 133 to 146 have a defect in `moveBefore()`. A field in a row that moved still has the focus, but the browser does not add the typed text. The user must click in the field again. Version 147 is correct.
- In Firefox, a `<textarea>` in the [shadow root](https://developer.mozilla.org/docs/Web/API/ShadowRoot) of an element in a row loses the focus when the row moves. If the shadow root has `delegatesFocus`, its first field gets the focus.
- When one row moves down one place, the row after it moves up instead. When two or more rows move down in one change, the rows after them can move instead.
