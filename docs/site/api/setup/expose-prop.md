---
order: 60
---

# `exposeProp()`

Makes a property on the element of a component, so that other code can read and write its signal.

```ts
exposeProp(host, name, initial)
```

## Parameters

| Parameter | Description |
|---|---|
| `host` | The element of the component. |
| `name` | The name of the property. |
| `initial` | The value at the start, if other code did not set the property before. |

## Example

The form reads and writes `value` of the stars. The stars do not know the form.

[Star rating](../../../../examples/star-rating/)

`exposeProp()` returns a [signal](../signals/signal.md). The property and the signal always have the same value.

## Types

TypeScript must know the property. Add the type of your element to `HTMLElementTagNameMap`, as the example does. `get('star-rating')` then has this type in each component.

```ts
interface StarRatingElement extends HTMLElement {
  value: number;
}
declare global {
  interface HTMLElementTagNameMap {
    'star-rating': StarRatingElement;
  }
}
```

`declare global` works only in a file with an `import` or an `export`.

## Details

- Other code can set the property before the setup runs. `exposeProp()` keeps this value.
- Do not use a name that each HTML element has already, such as `title`. An earlier value is then lost.
- If the element leaves the page and returns, it keeps the last value.
- An effect that reads the property follows its signal.

> **Do not read the property in the setup of a parent.** A parent starts before its children, so the property does not exist yet. The value is `undefined`, and an effect does not follow it later. Read it in an event handler, or use a [shared value](../../guide/shared-values.md). You can always write it.
