---
order: 80
---

# `getJson()`

Returns the data that the server put in the page as JSON.

```ts
getJson(root, name)
```

## Parameters

| Parameter | Description |
|---|---|
| `root` | The element that contains the JSON, often the `host`. It can also be the `document`. |
| `name` | The text of the attribute `data-json`. |

## Example

The server sends the numbers of the week with the component.

[Week total](../../../../examples/week-total/)

## The HTML

```html
<script type="application/json" data-json="orders">
  { "workdays": [4, 6, 3, 5, 7], "weekend": [9, 8] }
</script>
```

The browser does not run a script with this type. A strict [Content-Security-Policy](https://developer.mozilla.org/docs/Web/HTTP/Guides/CSP) also permits it.

> **Escape the `<` in the JSON.** A text with `</script>` ends the element, and other HTML can follow. Write each `<` as `\u003c` on the server: `JSON.stringify(data).replaceAll('<', '\\u003c')`. [PHP, Rails and Django](../../start/server-languages.md) have their own functions for this.

## Details

- Give the type of the data: `getJson<Orders>(host, 'orders')`. Swarupa does not check the data.
- It throws an error if the element is missing, is empty, or has incorrect JSON. The error has the name.
- It reads the data one time, and returns a new object for each call.
- For a small value, a [`data-*`](https://developer.mozilla.org/docs/Web/HTML/How_to/Use_data_attributes) attribute is simpler: `host.dataset.price`.
