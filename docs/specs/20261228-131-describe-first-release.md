# The first changelog says what each package contains

**Status:** planned. **Issue:** #131
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0014](../adr/0014-lint-package.md)

The changelogs and the GitHub releases of `0.1.0` have only the line "The first release." A reader does not learn what a package does. Each package now gets its own text.

## Decisions

1. **One changeset for each package replaces `first-release.md`.** A changeset puts the same text in each package that it names.
2. **Each text has an introduction and a short list.** The GitHub release shows the same text, and the list says what each part does.
3. **The list of `swarupa` has the groups of the API pages, in the same sequence.** A reader finds the same groups in the documentation. The list names each function.
4. **The thread of #24 checks the version pull request #130 before its merge.** #130 changes only after the merge of this issue, and that merge closes #131.

## Design

`.changeset/first-swarupa.md`:

```markdown
The first release. Swarupa adds behavior to HTML that the server renders, in under 5 KB and without dependencies.

- **Setup:** `define()` makes a component from a custom element. `on()` and `delegate()` listen to events. `onCleanup()` runs a function when the component goes away, and `onVisible()` when an element comes into view. `exposeProp()` gives a signal to other code. `readAttr()` follows an attribute, and `getJson()` reads data from the page.
- **Signals:** `signal()` and `computed()` make values, and `effect()` runs again when they change. `untracked()` reads a value and does not follow it. `flush()` runs all waiting work now.
- **Page:** `bindText()`, `bindAttr()`, `bindClass()` and `bindStyle()` keep an element equal to signals. `bindInput()` connects a form input with a signal, in both directions. `each()` keeps the rows of a list equal to an array.
- **Shared values:** `shareWithChildren()` shares a value with all components inside an element. `readFromParent()` reads it.
```

`.changeset/first-swarupa-testing.md`:

```markdown
The first release. Helpers to test components that use Swarupa, with each test runner, in Node and in a real browser.

- `mount()` puts HTML on the page and starts its components. `cleanup()` removes it.
- `json()` makes the script tag that `getJson()` reads.
- `swarupa-testing/node` gives Node a page, with happy-dom.
```

`.changeset/first-swarupa-lint.md`:

```markdown
The first release. Two lint rules for components that use Swarupa.

- `use-define` reports a component that is a class. It works in ESLint, Oxlint and Biome.
- `selectors` reports a selector with a name that is not in the markup of the component. It works in ESLint and Oxlint, and with the command `swarupa-lint`.
```

## Out of scope

- The merge of #130 and the publication of `0.1.0` → #24
- The status line in `README.md`, which is true until the publication → #24

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `pnpm version-packages` gives each package `0.1.0` and a changelog that describes only the content of that package. | Run it in a clone, and read the three changelogs. | |
| Each statement in the changelogs is true for the code on `main`. | Compare each statement with the exports, the API pages and the result of `pnpm size`. The list of `swarupa` names each exported function. | |
| After the merge, #130 has the new texts, and its checks are green. | The thread of #24 reads #130 after the merge (decision 4). | |
