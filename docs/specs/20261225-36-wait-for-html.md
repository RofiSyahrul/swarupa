# A component starts correctly while the page loads

**Status:** implemented. **Issue:** #36
**ADRs:** [0002](../adr/0002-setup-in-a-microtask.md), [0015](../adr/0015-wait-for-the-html.md)

An async script can define a component before the browser read its content. The setup then finds no elements. Now components wait until the browser read all the HTML.

The user approved decision 1 and ADR 0015. The user skipped both gates, and did not approve the other decisions or this spec.

## Decisions

1. **The library waits for the HTML of the full page.** ADR 0015 has the reason and the alternatives.
2. **The queue waits for `readystatechange`, not for `DOMContentLoaded`.** `DOMContentLoaded` also waits for all normal module scripts, so components would start later.
3. **Each component waits, also one that a script adds.** One rule is easy to explain, and it keeps the document order.
4. **`flush()` does not start a component while the HTML loads, and gives no error.** Without its content, the component cannot start correctly.
5. **Effects, and `provide()` and `inject()` outside a component, do not wait.** They do not depend on the content of a component.
6. **The browser test uses a real server that sends the page in two parts.** The script asks for the second part after it defined the components. The test thus does not depend on time. WebKit runs an async module only after it read the HTML, so the test also uses `import()` in a classic script. All three browsers run that early.
7. **There is no changeset.** #23 adds the tool for changesets.

## Out of scope

- The tool for changesets → #23
- A component at the top of a slow page that starts before the end of the page → not planned
- A component that starts after the user stopped the loading in WebKit, where the state stays `loading` → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A decision says if the library waits for the HTML, or if this is a documented limit. | ADR 0015 exists, and ADR 0002 has a link to it. | The user decided this on 2026-12-25. `docs/adr/0015-wait-for-the-html.md` has the decision, and `pnpm lint` checks the links. |
| A browser test with a slow response proves it in three browsers. | `e2e/loading.test.ts`: the server sends the content of a component after a script defined it. The component starts and answers a click. A second component comes with the second part. The test fails without the change. | "import() in a classic script can define a component before the server sends its content" passes in Chromium, Firefox and WebKit. "an async module …" passes in Chromium and Firefox. With the `queue.ts` of `main`, all five fail with `has no "output"`. `pnpm test:browser`: 88 tests pass and 2 are skipped. |
| The size has less than 5,120 bytes. | `pnpm size`. | 3,845 bytes. `main` has 3,789 bytes. |
| If it is a limit: the documentation says which script tags work. | Not a limit. The README says that components wait, and what this costs. | "Components and the queue" in `packages/swarupa/README.md`. |
