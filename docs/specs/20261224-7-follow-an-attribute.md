# A component can follow an attribute that other code changes

**Status:** implemented. **Issue:** #7
**ADRs:** [0004](../adr/0004-own-signals.md), [0008](../adr/0008-size-and-dependencies.md), [0013](../adr/0013-browser-support.md)

A component could not follow an attribute that other code changes, such as `open` or `aria-expanded`. `fromAttr(element, name)` now gives a read-only signal with the value of the attribute.

## Decisions

1. **The value is the text of the attribute, or `null` without the attribute.** There is no conversion to a boolean or a number. An `open` attribute without a value gives `''`, so a component compares with `null`.
2. **It accepts each `Element`, not only an `HTMLElement`.** An SVG element also has attributes.
3. **The signal changes in the next microtask, and `flush()` does not include it.** `flush()` would need a list of all observers, and that list keeps removed elements in memory. A later version can add this without breaking code.
4. **The observer watches all attributes of the element, without `attributeFilter`.** HTML ignores the case of a name when it reads an attribute, but the filter does not. With the filter, `fromAttr(element, 'tabIndex')` has a correct first value and never changes.
5. **The signal is read-only at runtime too.** A write throws a `TypeError` in a module, as with `computed()`. This also helps pages without TypeScript.
6. **It stops with its scope and keeps its last value.** There is no function that stops it. Outside a scope, it follows the attribute as long as the element exists.
7. **An attribute that gets the same value again starts no effect.** A signal always works this way.

## Design

```ts
import { define, effect, fromAttr } from 'swarupa';

define('menu-panel', ({ get }) => {
  const details = get('details');
  const open = fromAttr(details, 'open');
  effect(() => {
    details.classList.toggle('is-open', open.value !== null);
  });
});
```

Each call has its own `MutationObserver`, because an observer cannot stop for only one element. A signal has the value, and an object with only a getter makes it read-only.

## Out of scope

- An endless loop between an effect and an attribute → #32
- The review of the name and the type → #10
- The API page → #18
- `flush()` that includes waiting attribute changes → not planned
- Conversion of the text to a boolean or a number → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The signal has the value of the attribute at the start, and `null` without the attribute. | `from-attr.test.ts`: a text, an empty attribute and no attribute. `types.test.ts`: the type is `string \| null`, and a write is a type error. | The test "… at the start, and null without the attribute" in `from-attr.test.ts` and the test of `fromAttr` in `types.test.ts` pass. |
| A later change of the attribute updates the signal. | `from-attr.test.ts`: a new value, a removed attribute, a name in another case, the same value again, and a write that throws. In three browsers, a click on a `summary` changes the text that an effect writes. | The 4 tests of changes, names and writes pass. In Chromium 161, Firefox 162 and WebKit 27.2, a click on the `summary` changed the text from "closed" to "open" and back. With `attributeFilter`, `tabIndex` kept its old value in all three, but happy-dom did not show this defect. |
| It works on each element, not only on the host. | `from-attr.test.ts`: the host, a child, and an SVG element. | The test "follows the host, a child and an SVG element" passes. In the same browsers, `viewBox` of an SVG element also changed its signal. |
| It stops with its scope. | `from-attr.test.ts`: after the component leaves the page, a change does not update the signal. After it returns, the new signal has the new value. In three browsers, the same steps have the same result. | The test "stops with its scope" passes. In the same browsers, the old signal kept `One` and the new one got `Two`, then `Three`. Without the cleanup, the check failed in all three. |
| A bundle without `fromAttr()` does not contain its code. | `pnpm test:package`: a bundle with only `on()` has no `MutationObserver`, and the full file has it. | `package.test.ts`: "a bundler removes the functions that a page does not use" passes. `pnpm size`: 3,159 bytes. |
