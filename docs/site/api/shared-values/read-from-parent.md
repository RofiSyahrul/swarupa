---
order: 20
---

# `readFromParent()`

Reads the value that the nearest parent shares.

```ts
readFromParent(host, token)
```

## Parameters

| Parameter | Description |
|---|---|
| `host` | The element of the component that reads the value. |
| `token` | The symbol that names the value. |

## Example

Each label reads the theme of the box around it.

[Theme box](../../../../examples/theme-box/)

`readFromParent()` returns a [`ReadonlySignal`](../signals/computed.md#types). Its value is `undefined` while no parent shares one.

> **Read the value in a binding or an effect.** A child can start before its parent. The value is then `undefined` first, and comes later. Write `() => theme.value ?? 'none'`.

## Details

- The search starts at the parent of `host`. A component can thus read a value and share a different one for the same token.
- If the component moves to another parent, the signal gets the value of the new one.

## Limits

- If other code moves a plain element that contains the component, the signal can get the new value late.
- Outside a setup, nothing stops it, and it keeps its host in memory.
