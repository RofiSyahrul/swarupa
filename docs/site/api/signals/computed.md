---
order: 20
---

# `computed()`

Makes a read-only value that comes from other signals.

```ts
computed(fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `fn` | A function that reads signals and returns the value. |

## Example

The total follows the number of tickets and the gift box.

[Order total](../../../../examples/order-total/)

Read it with `.value`, as a signal.

## Types

`ReadonlySignal<T>` is the type of a computed value. [`readAttr()`](../setup/read-attr.md), [`readOnEvent()`](../setup/read-on-event.md), [`readVisible()`](../setup/read-visible.md), [`readFromParent()`](../shared-values/read-from-parent.md) and the items of [`each()`](../page/each.md) also give this type. Code can read `.value`, but not write it.

## Details

- It calculates only when code reads it, and keeps the result until one of its signals changes.
- If the new result is the same as the old one, its readers do not run.
- For a simple calculation that you use one time, a function is sufficient: `bindText(output, () => count.value * 2)`.
- If `fn` throws an error, the code that reads the value gets the error. It calculates again after the next change.

## Limits

- Do not change a signal in `fn`. The result can then be old. Use an [effect](effect.md).
- A chain can have about 1,000 computed values, each of which reads the one before.
