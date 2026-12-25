# A developer gets names and types that will stay

**Status:** implemented. **Issue:** #10
**ADRs:** [0003](../adr/0003-find-elements-with-selectors.md), [0008](../adr/0008-size-and-dependencies.md), [0010](../adr/0010-separate-testing-package.md)

After the first release, a new name breaks the code of other people. The maintainer thus reviewed each public name, signature and error text. Two public types, some signatures and one error text change. All other names stay.

The maintainer approved decisions 1 to 5, decision 9 and the three tables. The user skipped both gates for the other parts of this issue. The agent made decisions 6 to 8, 10 and 11, and the user did not approve them.

## Decisions

1. **The type `Context` becomes `SetupContext`.** `GLOSSARY.md` avoids the word "context" for scopes and shared values, and other frameworks use it for shared values.
2. **`ReadonlySignal<T>` is a new public type.** `computed()`, `inject()`, `fromAttr()` and the item of `each()` have it. Before, a developer could not name their type.
3. **`delegate()` gives the match the type of its selector, as `get()` does.** Before, it was always an `HTMLElement`.
4. **The error of `readJson()` for missing data shows the script tag.** The developer then sees what the page needs.
5. **The review includes `swarupa` and `swarupa-testing`.** `swarupa-lint` exports no function for components.
6. **`Fn`, `Match`, `EventOf` and `ElementOf` stay internal.** A developer does not write these types, and a public type is a promise. A later version can add them without breaking code.
7. **The glossary gets the words "setup context" and "read-only signal".** The two public types need a word.
8. **TypeScript still accepts a read-only signal where code needs a `Signal<T>`.** It ignores `readonly` here, and `bind()` accepts any object with a `value` getter and setter ([ADR 0006](../adr/0006-bind-and-the-signal-wins.md)).
9. **`on()`, `delegate()` and `style()` have correct types for SVG elements.** `get('svg')` can return one. `on()` gives the correct event. The root of `delegate()` can be an SVG element. `style()` accepts each element that has styles, so also MathML. The maintainer approved this after the first review. It completes #63.
10. **`on()` and the root of `delegate()` also accept MathML elements with correct types.** One condition covers all elements that have the events.
11. **The type of a match comes only from the selector, also in an SVG element.** `.bar` thus gives an `HTMLElement`, and `a` gives an `HTMLAnchorElement`. `get()` has the same limit. A MathML tag gives an `HTMLElement`.

## The exports of `swarupa`

`Stop` is `() => void`. `Host`, `Field` and `Name` are type parameters. The names of other libraries come from their npm versions of 2026-12-25. `provide()` has `NoInfer` around the type of `fn`.

| Export | Signature | Comparable names |
|---|---|---|
| `define` | `(tag, setup: (context: SetupContext<Host>) => void): void` | `customElements.define`, Vue `defineCustomElement` |
| `SetupContext<Host>` | `{ host, get(selector), query(selector), queryAll(selector) }` | Vue `SetupContext`, Testing Library `getBy…`, `queryBy…`, `queryAllBy…` |
| `signal` | `<T>(initial: T): Signal<T>` | Preact `signal`, Vue `ref`, Solid `createSignal` |
| `Signal<T>` | `{ value: T }` | Preact `Signal` |
| `ReadonlySignal<T>` | `{ readonly value: T }` | Preact `ReadonlySignal`, Vue `ComputedRef` |
| `computed` | `<T>(fn: () => T): ReadonlySignal<T>` | Preact and Vue `computed`, Solid `createMemo` |
| `effect` | `(fn: () => void): Stop` | Preact `effect`, Vue `watchEffect`, Solid `createEffect` |
| `untracked` | `<T>(fn: () => T): T` | Preact `untracked`, Svelte and Solid `untrack` |
| `flush` | `(): void` | Solid `flush`, Svelte `flushSync` |
| `onCleanup` | `(fn: () => void): void` | Solid `onCleanup`, Vue `onScopeDispose`, Svelte `onDestroy` |
| `text` | `(element: Element, fn: () => string \| number): Stop` | Alpine `x-text`, jQuery `text` |
| `attr` | `(element: Element, name, fn: () => string \| number \| boolean \| null): Stop` | Alpine `x-bind`, jQuery `attr` |
| `toggleClass` | `(element: Element, name, fn: () => boolean): Stop` | `classList.toggle`, jQuery `toggleClass` |
| `style` | `(element: Element & ElementCSSInlineStyle, name, fn: () => string \| number): Stop` | Alpine `x-bind:style`, jQuery `css` |
| `bind` | `(element: Field, property, signal: Signal<Field[Name]>): Stop` | Svelte `bind:value`, Alpine `x-model` |
| `each` | `<T>(list: HTMLElement, items: () => readonly T[], key: (item: T) => string \| number, setup: (row: SetupContext, item: ReadonlySignal<T>) => void): void` | Svelte `{#each}`, Lit `repeat`, Solid `For`, Alpine `x-for` |
| `on` | `(target, type, handler, options?): Stop` | Svelte `on`, VueUse `useEventListener` |
| `delegate` | `(root: Document \| (Element & GlobalEventHandlers), type, selector, handler: (event, match: Match<Selector>) => void): Stop` | `delegate-it`, jQuery `delegate` |
| `fromAttr` | `(element: Element, name): ReadonlySignal<string \| null>` | None found. VueUse `useMutationObserver` is the nearest. |
| `prop` | `(host: Host, name: Name, initial: Host[Name]): Signal<Host[Name]>` | Lit `property`, Vue `defineProps`, Svelte `$props` |
| `provide` | `<T>(host: HTMLElement, token: Token<T>, fn: () => T): void` | Vue and Lit `provide`, Svelte `setContext` |
| `inject` | `<T>(host: HTMLElement, token: Token<T>): ReadonlySignal<T \| undefined>` | Vue `inject`, Lit `consume`, Svelte `getContext` |
| `Token<T>` | A symbol with the type of its value | Vue `InjectionKey` |
| `readJson` | `<T>(root: ParentNode, name): T` | None found |
| `onVisible` | `(element: Element, fn: () => void): Stop` | VueUse `useIntersectionObserver` |

## The exports of `swarupa-testing`

| Export | Signature | Comparable names |
|---|---|---|
| `mount` | `<E extends Element = HTMLElement>(html: string): E` | Testing Library `render`, Svelte `mount` |
| `cleanup` | `(): void` | Testing Library `cleanup` |
| `json` | `(name: string, data: unknown): string` | None found |
| `swarupa-testing/node` | An import without exports | `@happy-dom/global-registrator` |

## The error texts

An element in a text has its attributes and its closing tag, but not its content. The number of batches can also be 10000. Then the loop goes through other code, such as a `MutationObserver`.

| From | Text |
|---|---|
| `get` | `<x-a></x-a> has no "button"` |
| `get`, `query` | `<x-a></x-a> has 2 elements for "button", not one` |
| `text` | `text() cannot change <p></p>, because it has child elements` |
| `each` | `The list <ul></ul> has no <template> with one element` |
| `each` | `The list <ul></ul> has the key "a" two times` |
| `provide` | `<x-a></x-a> provides Symbol(theme) two times` |
| `readJson` | `There is no <script type="application/json" data-json="week"> with text` |
| `readJson` | `The embedded JSON "week" is not correct` |
| `computed` | `A computed value reads itself` |
| `flush` | `flush() cannot run in a setup, an effect, a computed value or a cleanup` |
| An endless loop | `Endless loop: this change came after 100 batches in a row. Does an effect or a setup start itself again?` |
| An endless loop | `Endless loop: <x-a></x-a> came on the page after 100 batches in a row. Does an effect or a setup start itself again?` |
| `mount` | `mount() needs HTML with one element at the top, not 2` |
| `mount` | `mount() found text next to the element: "Total:"` |
| `json` | `JSON cannot have the data "week"` |

## Out of scope

- The API pages → #18
- The type of an SVG or MathML match from more than its selector → not planned
- A changeset: the tool does not exist yet → #23
- The names and the messages of `swarupa-lint` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A table shows each export with its signature, and the name that comparable libraries use. | The tables above have each export of the two built `index.d.ts` files. | A script compared them: the tables have all 25 exports of `swarupa` and all 3 of `swarupa-testing`. The names of the other libraries are in their newest npm versions. |
| The maintainer decided on each proposed change, and the changes are done. | The answers in the chat. The type tests and `json.test.ts` fail before each change. | The maintainer approved the first four changes and the tables, and later decision 9. Before the changes, the typecheck failed for the two new types, `delegate()` and `style()`, and "readJson throws an error that names the missing data" failed. All pass now. The type tests of decision 9 also failed before the change. `svg.test.ts` uses SVG and MathML elements in the three browsers. `pnpm test:browser` passes in Chromium, Firefox and WebKit, and `pnpm test:package` passes. |
| Each public export has a doc comment and a type test. | Compare the exports with the comments in the built `index.d.ts` files, and with the names in the two `types.test.ts` files. | The same script found a comment and a type test for all 28 exports. With `any` as the match of `delegate()`, or a `Signal` as the item of `each()` or the result of `fromAttr()`, the typecheck fails. |
| The size has less than 5,120 bytes. | `pnpm size` before and after. | 3,924 bytes before, and 3,934 bytes after. |
