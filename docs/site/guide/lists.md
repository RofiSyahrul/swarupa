---
order: 70
---

# Lists

`each()` keeps the rows of a list equal to an array. The server sends the first rows, and a template for new ones.

[Task list](../../../examples/task-list/)

Two demos show larger lists: a [table with filter and sort](../../../examples/planet-table/), and a [task list without a database](../../../examples/task-board/).

## Write the HTML

1. Put one [`<template>`](https://developer.mozilla.org/docs/Web/HTML/Reference/Elements/template) first in the list, with the markup of one row.
2. Give each row from the server a `data-key`. It is the key of its item, for example an id from the database. `each()` adds it to new rows.
3. Write the same markup in the template and in the rows. In most server languages, one function or partial can write both. [PHP, Rails and Django](../start/server-languages.md) has examples.
4. Leave the changing texts and labels empty in the template. The bindings of the row fill them, as [`aria-label`](https://developer.mozilla.org/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-label) in the example.

## Put the list outside its form

A form can add rows to a list. If the rows have controls, such as buttons or inputs, put the list next to the `<form>`, and not in it. The example above does this.

Some versions of WebKit, the engine of Safari, have a defect. The page can crash if a script adds a control to a form while the Enter key submits this form. The browser then shows an empty page, or loads the page again. The crash comes only at some numbers of controls, so a test with a few rows can miss it. A click on the button works.

A control with the [`form`](https://developer.mozilla.org/docs/Web/HTML/Reference/Attributes/form) attribute is also a part of the form, at each place on the page. Rows from the server can have this attribute, but do not use it in the `<template>`.

The form does not send the inputs of the new rows. If the server needs them, add their values to the `FormData` that [your script sends](./forms.md#send-the-form).

## Start from the rows of the server

`each()` removes a row whose key is not in the array. The array must thus have all rows of the server at the start. There are two ways:

- **Read the rows,** as the example does. This is good for a row with one or two values.
- **Send the data as JSON** next to the list, and read it with [`getJson()`](../api/setup/get-json.md). This is better for a row with more data.

Read the value of an input always from the input, also if the other data comes from JSON. The user can change it before the script runs.

> **Do not start with an empty array.** `signal([])` removes all rows of the server.

Other code must not change the rows. For a library that puts HTML from the server on the page, read [htmx and Turbo](htmx-and-turbo.md#lists).

## Change the list

The array is a value of a signal. Give the signal a new array for each change:

```ts
import { signal } from 'swarupa';

const tasks = signal([{ id: '1', name: 'Drill', isDone: false }]);

// Add
tasks.value = [...tasks.value, { id: '2', name: 'Paint', isDone: false }];
// Remove
tasks.value = tasks.value.filter((task) => task.id !== '1');
// Change one item
tasks.value = tasks.value.map((task) => (task.id === '2' ? { ...task, isDone: true } : task));
// Sort
tasks.value = tasks.value.toSorted((a, b) => a.name.localeCompare(b.name));
```

A row with the same key keeps its element. Only the parts that are different change.

A new item needs a key that no other item has. Use the id from the server, or a counter as in the example.

To filter or sort only the view, do it in the second argument: `() => tasks.value.filter((task) => !task.isDone)`.

## Write the setup of a row

- `get()` of the row searches only in this row. Take it from the first argument: `({ get }, task) => …`.
- `task` is a signal that you can only read. Write `task.value.name` in a binding or a handler. Do not keep it in a variable: `const { name } = task.value` stays old after a change.
- To change the item, change the array.
- For a value of one row, use a function in the binding: `() => task.value.price * task.value.quantity`. You can also use `computed()` and `effect()` in the setup of a row. They stop with the row.
- A removed row takes the keyboard focus with it. Move the focus to another element, as the example does after "Remove".

## An input in a row

The item of a row is read-only, so [`bindInput()`](../api/page/bind-input.md) cannot write it. Give `bindInput()` an object with a getter and a setter. The setter changes the array:

[Number list](../../../examples/number-list/)

The array starts from the values of the inputs. The sum is a [computed value](../api/signals/computed.md) of the array, so it follows each row. An empty input gives `NaN`, and `amount || 0` counts it as zero.

The input in the template needs no value, because the signal wins at the start.

`queryAll('li')` does not find the row in the `<template>`. The browser keeps the content of a template outside the page.

## Animate a row that leaves

`each()` removes the element of a row immediately. A [view transition](https://developer.mozilla.org/docs/Web/API/View_Transition_API) can still animate it, because the browser keeps a picture of the old page. It also moves the other rows to their new places.

[Guest list](../../../examples/guest-list/)

1. Give each row its own [`view-transition-name`](https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/view-transition-name). It must be a correct name in CSS, so start it with a text: `guest-1`, and not `1`.
2. Change the signal in the function of [`startViewTransition()`](https://developer.mozilla.org/docs/Web/API/Document/startViewTransition).
3. Call [`flush()`](../api/signals/flush.md) at the end of this function. The browser then takes the picture of the new page.
4. If the user prefers less motion, or the browser has no view transitions, only change the signal. The list is correct in each case.

A view transition has these limits:

- You start it for each change. A change without it has no animation.
- The function runs a short time after the click. Read the values that it needs, such as the new array, in it.
- A new transition ends the one before it, and its promise `ready` then has an error. Catch it, as the example does.
- During the animation, the page does not get clicks. Use a short animation.
- The browser changes the full page from the old picture to the new one. Other elements with a `view-transition-name` move too. If the list keeps its height, as in the example, the page below it stays in its place.

## An empty list

CSS can show a text if the list has no rows:

```css
ul:not(:has(li))::after {
  content: "There are no tasks.";
}
```

For a normal text, put it next to the list with `hidden`, and bind this attribute: `bindAttr(get('.empty'), 'hidden', () => tasks.value.length > 0)`.
