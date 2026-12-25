# A component can share a value with the components inside it

**Status:** implemented. **Issue:** #9
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md), [0007](../adr/0007-inject-returns-a-signal.md), [0008](../adr/0008-size-and-dependencies.md)

A parent component could give a value to the components inside it only with a property on each one. Now `provide()` shares a value, and `inject()` gives a read-only signal with the value of the nearest parent. The sequence of the scripts makes no difference.

## Decisions

1. **A token connects the two functions: a symbol with the type `Token<T>`.** Two tokens never collide, and the package exports only a type for it. A text needs a global interface, and two libraries can use the same text.
2. **`provide()` gets a function, as `text()` does.** The children follow each signal that the function reads. A plain value needs no signal: `() => api`.
3. **Both functions get an element, as `prop()` does.** It is a host, a row of `each()`, or an element such as `document.body`. The library has no hidden current host.
4. **`inject()` starts at the parent element of its host.** A component can thus read the value of its parent and provide a different one with the same token.
5. **A child that moves in one task keeps its signal.** The signal gets the value of the new parent in the next microtask, or with `flush()`. Without a parent for the token, the value is `undefined`.
6. **When a parent stops and the child stays on the page, the next parent outside wins.** Without one, the value is `undefined`. This occurs when the setup of the parent throws an error after `provide()`.
7. **When the child leaves the page, its signal stays connected to its last parent.** A cleanup of the child can thus still use the value, for example to remove itself from a list. A child that returns in a later task gets a new signal.
8. **The same token two times on one element is an error.** It names the token and the element. "The last one wins" hides a mistake.
9. **The signal is read-only at runtime too.** A write throws a `TypeError` in a module, as with `computed()`.

## Design

```ts
import { define, inject, provide, signal, text, type Token } from 'swarupa';

const theme: Token<'light' | 'dark'> = Symbol('theme');

define('theme-box', ({ host }) => {
  const mode = signal<'light' | 'dark'>('dark');
  provide(host, theme, () => mode.value);
});

define('theme-label', ({ host, get }) => {
  const mode = inject(host, theme);
  text(get('output'), () => mode.value ?? 'none');
});
```

- `provide<T>(host: HTMLElement, token: Token<T>, fn: () => T): void`
- `inject<T>(host: HTMLElement, token: Token<T>): { readonly value: T | undefined }`
- `GLOSSARY.md` gets the words "Shared value" and "Token".

Both functions stop with their scope. Outside a scope, they never stop.

## Out of scope

- A default value in `inject()`, because `?? 'dark'` does this → not planned
- A function that stops `provide()` or `inject()` before its scope → not planned
- Parents outside a shadow root → not planned
- Shared values between two copies of the library on one page → not planned
- The guide and the API pages → #18
- A changeset: the tool does not exist yet → #23

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `inject()` returns a read-only signal. Its value is `undefined` until a parent provides one. | `inject.test.ts`: no parent, a later parent, a change of a signal in `fn`, and a write that throws. | The tests "the value is undefined without a parent …", "a child that starts before its parent …" and "the child follows the signals …" pass. |
| The nearest parent wins. | `inject.test.ts`: two parents, two tokens, a component that reads and provides the same token, a row, and the same token two times. | The tests "the nearest parent wins …", "two tokens …", "a component can read the value of its parent …", "a row follows …" and "the same token two times …" pass. |
| It works when the script of the child loads before the script of the parent. | `inject.test.ts`: `define()` of the child runs in an earlier task, also with an inner parent that comes last. In three browsers, two module scripts in this sequence show the value. | The unit tests pass. In Chromium 161, Firefox 162 and WebKit 27.2, the text changed from "none" to "Ada 0", and a click changed it to "Ada 1". Without the new search, the check failed in all three. |
| When the parent goes away, or the child moves to another parent, the signal has a defined and tested value. | `inject.test.ts`: one test for each case of decisions 5, 6 and 7. In three browsers, a moved child keeps its state and shows the value of the new parent. | The tests about moves, a parent that stops, a setup that throws, cleanups and a child that returns pass. In the same browsers, a click moved the child and its text changed from "0 light" to "1 dark", "2 undefined" and "3 light". Without the new search, the check failed in all three. |
| TypeScript connects the type of the provided value with the type of the signal. | `types.test.ts`: the type of the signal, and type errors for an incorrect value, an incorrect token and a write. | The test "a token connects the type …" in `types.test.ts` passes the typecheck. |
| The size has less than 5,120 bytes, and a bundle without `inject()` does not contain its code. | `pnpm size`. `pnpm test:package`: a bundle with only `define()` does not have the code. | 3,578 bytes. `main` has 3,407 bytes. The test "a page with define() does not get the code of inject()" passes. |
