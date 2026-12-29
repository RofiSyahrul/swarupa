> **Superseded in part by [#19](./20261227-19-build-the-demos.md), [#22](./20261228-22-readme-community-files.md) and [#165](./20261230-165-divide-browser-tests.md):** decision 10 (a plain HTML example can also have `<name>.shared.ts`). Decision 3 (the links in the package READMEs are full addresses). Decision 17 (two jobs for each browser, and one required check `browser`).

# A reader can learn Swarupa from its documentation

**Status:** implemented. **Issue:** #18
**ADRs:** [0006](../adr/0006-bind-and-the-signal-wins.md), [0012](../adr/0012-docs-in-markdown.md), [0014](../adr/0014-lint-package.md)
**Supersedes:** [#17](./20261226-17-running-examples.md) decisions 1 and 11, [#16](./20261225-16-docs-site-shell.md) decision 7, [#4](./20261224-4-test-in-three-browsers.md) decision 8

The site had two pages, and the README of `swarupa` had all the rest. This issue writes the guides and the API pages, with an example for each function. The example of the landing page also moves to `examples/`, so the reader sees the files that run.

## Decisions

### Pages

1. **There are 11 new pages next to the 20 API pages.** `guide/` has Components, Elements, Events, Signals, Bindings, Forms, Lists, Shared values, Tests and Lint rules. `more/` has "How it works". "Getting started" stays one page with a path for a bundler, a CDN and Astro, because the component is the same.
2. **The page of a function explains its types, and the guide "Tests" explains `swarupa-testing`.** These helpers cannot run on a page. `pnpm check` thus requires API pages only for the functions of `swarupa`.
3. **Each fact has one place.** The internals move from the README to "How it works". The limits of a function move to its API page. The three READMEs keep an introduction, an example, the install command and links. The links are relative, so `docs-check` checks them.
4. **The CDN address is `https://cdn.jsdelivr.net/npm/swarupa@0.1`.** It gets the fixes of 0.1, and no breaking change. It does not work before #24, which checks the install commands.
5. **The pages do not compare the speed with other libraries.** They link to the benchmarks. #20 writes the comparison.
6. **The list of functions without a page goes away, with its code.** An export without a page is then always an error.

### Style

7. **Parameters are a table with "Parameter" and "Description".** GitHub also shows it well. A wide table scrolls in its own area, and a keyboard can reach it.
8. **A note is a quote that starts with a bold sentence.** An alert of GitHub, such as `[!NOTE]`, shows its mark as text in other tools.

### Examples

9. **Functions can share an example.** One for each function would give many that are almost the same. "Design" has the list.
10. **`index.html` starts with the tags that load the CSS and the script.** The reader sees how the files connect. The tab shows the full file, and the site removes the tags only from the result. `pnpm check` fails if a tag is missing or incorrect.
11. **An example can have `<name>.astro` in place of `index.html`.** Its script is then `<name>.client.ts`, and code for the server and the browser is in `<name>.shared.ts`, as in the site. It can also have other `.ts` files for the server. The other examples keep `<name>.ts`, because they have only browser code. `city-filter` is the only Astro example. The landing page and `/cities` use this component, so the markup has one source.
12. **A documentation page links to an Astro example, and does not run it.** An import of the component would load its script and CSS on each documentation page. "Getting started" links to `city-filter`, and `pnpm check` requires such a link.
13. **The landing page shows `city-filter.astro` and `city-filter.client.ts`, and not a copy.** A text says that each server language can write this HTML. The 100 cities and the filter function are in their own files, and each page links to the folder.

14. **An example that connects components has all of them in one script.** The reader sees both sides in one tab. `theme-box` also has two `<theme-label>`, one of them deeper. `star-rating` also has `<review-form>`, which writes and reads the property. The guide shows the form with one file for each component and one for the token.

### Proof

15. **A new agent builds a shopping basket from the pages only.** It has the packed packages, and not the repo. The basket has quantities, a button that removes a product, and a total. After corrections, a second new agent does it again. This is not a permanent script.
16. **`/verify` checks the types of the code samples one time.** A permanent tool for this costs more than it gives, because the examples have their own checks.

### CI

17. **CI has one job for each browser, with a limit of 20 minutes.** The tests open each page in different sizes and themes, and CI runs one test at a time. One job for all browsers thus needs more than 10 minutes. Two tests at a time can make a test unstable, and there are no retries. The checks are `browser (chromium)`, `browser (firefox)` and `browser (webkit)`. #24 must thus require five checks.

### Links

18. **The first mention of a Web API on a page links to MDN.** The page then explains only Swarupa. `docs/coding-standards.md` has the rules. No permanent check opens these links, because CI then fails when MDN has a problem.

The user approved decisions 1 to 10, 15 and 16 before the spec. The user asked for `city-filter` in `examples/` with Astro. Decisions 11 to 13 say how. The user named the files in decision 11. Decision 14 came from a question of the user about the spec. The user approved decision 17 after the first run in CI, and added decision 18 in the review of the pull request.

## Design

| Example | Functions | Guide that runs it |
|---|---|---|
| `save-button` | `define()`, `on()` | Components |
| `click-counter` | `signal()`, `bindText()` | Signals |
| `order-total` | `computed()` | Signals |
| `count-down` | `effect()`, `onCleanup()` | Components |
| `change-log` | `untracked()` | Signals |
| `grow-panel` | `flush()` | Signals |
| `info-panel` | `bindAttr()`, `bindClass()` | Bindings |
| `volume-slider` | `bindStyle()` | Bindings |
| `name-field` | `bindInput()` | Forms |
| `task-list` | `each()` | Lists |
| `tag-list` | `delegate()` | Events |
| `theme-box`, with `theme-label` | `shareWithChildren()`, `readFromParent()` | Shared values |
| `star-rating`, with `review-form` | `exposeProp()` | Components |
| `open-label` | `readAttr()` | Elements |
| `seen-mark` | `onVisible()` | Elements |
| `week-total` | `getJson()` | Elements |
| `city-filter` | the landing page and `/cities` | Only a link, in Getting started |

"Tests", "Lint rules" and "How it works" have only code samples, because their code does not run on a page.

```html
<link rel="stylesheet" href="./save-button.css" />
<script type="module" src="./save-button.ts"></script>

<save-button>
  <button type="button">Save</button>
</save-button>
```

```
examples/city-filter/
  city-filter.astro       the markup, the styles and the script tag
  city-filter.client.ts   the component
  city-filter.shared.ts   the filter, for the server and the browser
  cities.ts               the 100 names, only for the server
```

`docs/design/api.html` goes away. The other mockups stay for #19.

## Out of scope

- The benchmark, comparison and limits pages, and `llms.txt` → #20
- The demos → #19
- The README of the repo, and what npm needs from the READMEs of the packages → #22
- A changeset, because the tool does not exist yet → #23
- A permanent check of the code samples in Markdown → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Getting started has a path for a bundler, for a CDN and for Astro. | Follow each path in a project outside the repo, with the packed package. The button works in a browser. For the CDN, a local server gives the packed file, because npm does not have it yet. | | The three paths ran outside the repo with the packed package: Vite, Astro, and the CDN page. In each, the mark `✓` comes after a click, without an error. The first try showed `âœ“` in Vite and Astro, so the CSS now uses `\2713`. |
| There are guides for components, elements, events, signals, bindings, forms, lists, shared values and tests. | `pages.test.ts` opens each page in three browsers, in both themes, at 320, 390 and 1440 pixels. | | `pages.test.ts` and `no-javascript.test.ts` pass for each page in the three browsers. The full run has 1,197 passed and 3 skipped. |
| Each public export has an API page with at least one running example. | `docs-check` without the list. Each example has a browser test. The types of `swarupa` are on the page of a function. | | `docs-check`: "104 Markdown files are correct", without the list. The 17 examples have browser tests, and all pass. Each of the four types is on the page of a function. |
| A page explains the rules of `swarupa-lint` and the config for ESLint, Oxlint and Biome. | Copy each config from the page to a project outside the repo. Each linter finds a class component and a wrong selector, where the page says so. | | ESLint and Oxlint reported both defects. Biome reported the class, and the command reported `.missing`. The configs came from the page by a script. |
| "How it works" explains the internals. The package README links to it and is short. | `docs-check` checks the link. The README has fewer than 60 lines. | | `docs-check` passes. The README of `swarupa` has 37 lines. |
| The form guide starts a signal from the value of the server. | `name-field.test.ts`: the input keeps the value of the server, and the signal has it. | | `name-field.test.ts`: "the input keeps the value of the server, and a reset gives it back" and "the input keeps a text that the user typed before the script ran". |
| An agent without other context builds a small component from the pages. Each problem that it finds is fixed. | Decision 15. Run its component in a browser: change a quantity, remove a product, and compare the total. | | Two agents built the basket, and each component worked at the first try. The first one found 15 gaps, and the second one 3 problems. The pages have the corrections. In Chromium, the second basket shows 19.25, then 28.25 for 4 notebooks, then 27.00 without the eraser. |
| The example of the landing page is a folder in `examples/`, and the page shows the files that it runs. | `landing.test.ts` compares the code with the files on the disk. The form and the script find the same cities. | | `landing.test.ts`: "the page shows the files that it runs". `city-filter.test.ts`: "the script and the server find the same cities". |
