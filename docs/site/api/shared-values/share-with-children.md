---
order: 10
---

# `shareWithChildren()`

Shares a value with all components inside an element, at each depth.

```ts
shareWithChildren(host, token, fn)
```

## Parameters

| Parameter | Description |
|---|---|
| `host` | The element of the component that shares the value. |
| `token` | The symbol that names the value. |
| `fn` | A function that reads signals and returns the value. |

## Example

The box shares its theme. Each label inside it follows.

[Theme box](../../../../examples/theme-box/)

A child gets the value with [`readFromParent()`](read-from-parent.md) and the same token.

## Types

`Token<T>` is a symbol that names a shared value of the type `T`:

```ts
import type { Token } from 'swarupa';

export const themeToken: Token<'light' | 'dark'> = Symbol('theme');
```

TypeScript then checks the value in the parent and in the child. Put the token in its own file if the components have different files.

## Details

- The value follows the signals that `fn` reads.
- To let the children change the value, share the signal itself: `() => theme`.
- The value stops when the component leaves the page.
- The same token two times on one element is an error. Two parents can use the same token, and a child then gets the value of the nearest one.

## Limits

- Two copies of the library on one page do not share values.
- A component in a [shadow root](https://developer.mozilla.org/docs/Web/API/ShadowRoot) does not get the value of a parent outside it.
- Outside a setup, nothing stops the value.
