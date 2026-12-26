---
order: 80
---

# Shared values

A component can give a value to all components inside it. The components between them do not need to know it.

[Theme box](../../../examples/theme-box/)

1. The **token** names the value. `Token<Theme>` also gives its type.
2. The parent shares the value with [`shareWithChildren()`](../api/shared-values/share-with-children.md).
3. A child reads it with [`readFromParent()`](../api/shared-values/read-from-parent.md), at each depth.

## Use one file for each component

The example has its two components in one file. In a project, each component has its own file, and the token too:

```ts
// theme-token.ts
import type { Token } from 'swarupa';

export type Theme = 'light' | 'dark';
export const themeToken: Token<Theme> = Symbol('theme');
```

```ts
// theme-box.ts
import { define, shareWithChildren, signal } from 'swarupa';
import { type Theme, themeToken } from './theme-token.ts';

define('theme-box', ({ host }) => {
  const theme = signal<Theme>('light');
  shareWithChildren(host, themeToken, () => theme.value);
});
```

```ts
// theme-label.ts
import { bindText, define, readFromParent } from 'swarupa';
import { themeToken } from './theme-token.ts';

define('theme-label', ({ host }) => {
  const theme = readFromParent(host, themeToken);
  bindText(host, () => theme.value ?? 'none');
});
```

The browser can load these scripts in each sequence.

## The value can be missing

`readFromParent()` gives a signal, and its value can be `undefined`. This happens if no parent shares a value, or if the parent starts later. A binding or an effect gets the value when it comes:

```ts
bindText(host, () => theme.value ?? 'none');
```

## Let a child change the value

Share the signal itself, and not its value. The child can then write it:

```ts
import { define, on, readFromParent, shareWithChildren, type Signal, signal, type Token } from 'swarupa';

const countToken: Token<Signal<number>> = Symbol('count');

define('count-box', ({ host }) => {
  const count = signal(0);
  shareWithChildren(host, countToken, () => count);
});

define('count-button', ({ host, get }) => {
  const shared = readFromParent(host, countToken);
  on(get('button'), 'click', () => {
    const count = shared.value;
    if (count) count.value++;
  });
});
```

## Select the correct way

| Need | Use |
|---|---|
| Components inside one parent need its value. | A shared value |
| All components of the page need the same value. | A [signal in its own file](signals.md#share-a-signal) |
| A parent uses one child. | A property, with [`exposeProp()`](../api/setup/expose-prop.md) |
