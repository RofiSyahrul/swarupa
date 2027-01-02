---
order: 15
---

# `savedSignal()`

Makes a signal that the browser saves. It has the same value after a reload. By default, it also has it in the next visit.

```ts
savedSignal(key, { parse, storage })
```

> Needs `swarupa` 0.3 or later.

## Parameters

| Parameter | Description |
|---|---|
| `key` | The name of the value in the storage. |
| `parse` | Optional. A function that makes the value from the saved data. Without it, the value is a text. |
| `storage` | Optional. A function that returns the storage. The default is [`() => localStorage`](https://developer.mozilla.org/docs/Web/API/Window/localStorage). |

## Example

The draft is there again after a reload. Without a draft, the field has the text of the server.

[Draft field](../../../../examples/draft-field/)

- `savedSignal('draft')` returns a [`Signal<string | null>`](signal.md#types). It is `null` if `localStorage` has no value with this key.
- A write of `null` removes the saved value.
- The storage has the text itself, without quotes. A script without Swarupa can thus read it.
- The object `text` connects the draft with the text of the server. [`bindInput()`](../page/bind-input.md) accepts each object with a `value`.

## Save other types

With `parse`, the storage has JSON. `parse` gets the data after [`JSON.parse()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), and its result is the value of the signal:

[Shown columns](../../../../examples/shown-columns/)

The type of the data is `unknown`, because it can come from an old version of your page. Check it before you use it. If `parse` throws an error, or if the text is not correct JSON, the value is `null`.

A library such as [Zod](https://zod.dev/), [Valibot](https://valibot.dev/) or [ArkType](https://arktype.io/) can do this check:

```ts
import { savedSignal } from 'swarupa';
import { z } from 'zod';

const View = z.object({ size: z.number(), isDark: z.boolean() });
const view = savedSignal('view', { parse: (saved) => View.parse(saved) });
```

`parse` can also change the data, for example into a [`Date`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Date):

[Last visit](../../../../examples/last-visit/)

Load the page again, and the time changes.

`parse` runs only when the signal reads a new text from the storage. A write uses [`JSON.stringify()`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify). Thus `parse` must accept the JSON of its own result. It must return the value immediately, and not a promise.

## Use another storage

[`sessionStorage`](https://developer.mozilla.org/docs/Web/API/Window/sessionStorage) keeps the value only for this tab:

[Visit count](../../../../examples/visit-count/)

Load the page again, and the count goes up. Open this page in a new tab, and the count starts at 1.

Each object with the methods `getItem()`, `setItem()` and `removeItem()` of [`Storage`](https://developer.mozilla.org/docs/Web/API/Storage) works. They must answer immediately. The option is a function, because a browser can throw an error when code reads `sessionStorage`.

## If the server sent a different value

The server does not know the saved value. The page thus shows the HTML of the server first, and changes when the component starts. Use the value of the server until there is a saved one: `saved.value ?? valueOfTheServer`. The [first example](#example) does this.

For a theme, this change is a flash. There are two solutions:

- **A small script in the `<head>`** reads the storage before the browser paints, and sets an attribute of `<html>`. It must be a classic script, because a module runs later. This site does this for its theme.
- **A [cookie](https://developer.mozilla.org/docs/Web/HTTP/Guides/Cookies).** The browser sends it with each request, so the server can write the correct HTML. Give `storage` an object that reads and writes [`document.cookie`](https://developer.mozilla.org/docs/Web/API/Document/cookie).

## Details

- A change in another tab changes the signal too, in `localStorage`. This includes [`clear()`](https://developer.mozilla.org/docs/Web/API/Storage/clear).
- After the Back button, the browser can show the page as the user left it. The signal then reads the storage again, and gets a change from a later page of the same tab.
- A write goes to the storage immediately. The page changes in a [microtask](https://developer.mozilla.org/docs/Web/API/HTML_DOM_API/Microtask_guide), as with each signal.
- If the browser blocks the storage, or if it is full, there is no error. The signal then works until the page closes, or until the saved text changes.
- If JSON cannot contain a value, such as an object that contains itself, the write throws an error and changes nothing. JSON leaves out other values without an error, such as `undefined` or a function. They are `null` after a reload.
- At the top of a file, the signal follows the other tabs until the page closes. In a setup, it stops when the component leaves the page.

## Limits

- Each call makes its own signal. Two signals with the same key on one page do not follow each other. Make one at the top of a file, and [import it](../../guide/signals.md#share-a-signal) in each component that needs it.
- The signal does not follow a change by other code on the same page, such as `localStorage.setItem()`. It can get this change later, with the next change from another page.
- After the Back button, Firefox can show the page as the user left it. If a later page of the same tab changed `sessionStorage`, the signal then keeps its old value, because [Firefox returns the old text](https://bugzilla.mozilla.org/show_bug.cgi?id=1868833). With `localStorage`, it has the new value.
