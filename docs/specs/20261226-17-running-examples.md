> **Superseded in part by [#18](./20261226-18-guides-and-api-pages.md), [#89](./20261226-89-menus-and-code-colors.md), [#19](./20261227-19-build-the-demos.md) and [#152](./20270101-152-157-late-code-server-languages.md):** decision 1 (`index.html` also has the tags for the CSS and the script, and an example can have an `.astro` file and more scripts), decision 11 (the list is gone) and decision 18 (browser code that two components share is in `<name>.browser.ts`). Also decision 9 (for an example that a demo page runs, a link is sufficient).

# A reader can run an example on its documentation page

**Status:** implemented. **Issue:** #17
**ADRs:** [0012](../adr/0012-docs-in-markdown.md), [0014](../adr/0014-lint-package.md)

A page of the documentation could show code, but not run it. Now a link to a folder in `examples/` becomes the running example with its code. `pnpm check` finds missing examples and incomplete API pages.

## Decisions

1. **An example has `index.html`, `<name>.ts` and an optional `<name>.css`.** `index.html` has only the markup of the component. Another file is an error. The reader thus sees each file that runs, and the CSS also works without JavaScript.
2. **A paragraph with only a link to the folder becomes the example.** The text of the link is its name. In a sentence, the link stays a link to the folder on GitHub. `docs-check` finds examples with the renderer of the site, so the two always agree.
3. **The site reads the files when it builds the page, not when it renders the Markdown.** Astro keeps rendered Markdown in a cache, so a changed example could show its old code.
4. **The example has the result, one tab for each file, and the link "Open the folder".** The script is the first tab. The arrow keys, Home and End move between the tabs.
5. **Without JavaScript, there are no tabs.** All files are visible, one below the other, with their names. The result stays visible, because it is the HTML from the server, and a text says that JavaScript is off.
6. **A Swarupa component runs the tabs and loads the script of its example.** A page loads only the scripts of its own examples.
7. **The same example two times on one page is an error.** Its ids would not be unique.
8. **`examples/` is a private workspace package.** Its scripts import from `swarupa` as a user does. `pnpm check` checks their types, their selectors and `use-define`.
9. **The browser test of an example is `apps/docs/e2e/examples/<name>.test.ts`.** It uses the example on the built site. `pnpm check` fails when an example has no test, or when no page shows it.
10. **Each function that `swarupa` exports has one API page: `docs/site/api/<group>/<name>.md`.** The name is in kebab-case. A page in `api/` without such a function is an error. The page of a function explains its types.
11. **A list has the 20 functions that have no page yet.** A new function without a page fails. A name in the list that has a page also fails, so the list can only become shorter. #18 deletes it.
12. **An API page has compulsory parts, in this sequence:** the title `` `name()` ``, a paragraph, a code block with the call, `## Parameters` and `## Example`. A call without parameters needs no "Parameters". "Example" must have a running example. Other sections are optional, because a compulsory one would get text without value. Guides have no fixed parts.
13. **`selectors` reads `.html` markup with `parse5` 8.1.1 or later.** It follows the HTML standard, so the rule sees the same elements as a browser. It also reads the content of a `<template>`. `ultrahtml` lost attributes, and the parser of Astro reads `{` as code.
14. **This issue has one example, `save-button`.** The pages "define()" and "Getting started" show it.
15. **This issue deletes the mockup `guide.html`.** `api.html` stays until #18, because its table and its note have no real page yet.
16. **The search also finds the code of the examples.** The reader sees this code on the page. Without this, the search would lose words that it found before.
17. **The loader of the pages also writes `.astro/search-pages.json`, and the Worker imports this file.** The text does not change after the build. The Worker thus has no Markdown and no rendered pages in its code. The file has no address on the site, and Git ignores it. The user added this decision in the review of the code.
18. **Code that the browser shares with the server or the build is in `<name>.shared.ts`.** A `.client.ts` file imports only shared files, permitted packages and the scripts of the examples. A test checks this. The build does not always remove unused code: a list of the Markdown reader was in the script of the menu. The user added this decision in the review of the code.

## Design

```
docs/site/…/define.md      [Save button](../../../../examples/save-button/)
  → Markdown plugin        <doc-example data-name="save-button">Save button</doc-example>
  → features/docs/         splits the HTML there, and puts running-example.astro in
  → browser                <running-example> starts the tabs, then imports save-button.ts
```

The rules for examples and API pages are in `scripts/docs-check/`, next to the rules for links.

## Out of scope

- The other API pages, the guides and their examples → #18
- The styles for tables and notes → #18
- The demos → #19
- An editor for the code of an example → #25

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Pages in `docs/site/` render without MDX. | The browser tests open each page. No file of the site is MDX, and no package for MDX is a dependency. | `pages.test.ts` opens each page in three browsers, in both themes, at 320, 390 and 1440 pixels. There is no `.mdx` file and no `@astrojs/mdx`. |
| A link to an example on its own line shows the result and the code. The site runs the same files that it shows. | Browser tests: the result works, and each tab has the text of its file on the disk. Without JavaScript, all files are visible. | `running-example.test.ts`: "each tab shows its file", "the keyboard moves between the tabs", "the example works after a navigation in the site" and "all files are visible with their names, and there are no tabs". Each compares the text with the file on the disk. |
| On GitHub the link opens the folder. | `docs-check` finds the folder from the path of the page. After the push, open the link on GitHub. | `docs-check` fails for a wrong folder. The GitHub API finds the folder `examples/save-button` at the commit of the branch. |
| A test runs each example in a browser. | `save-button.test.ts` clicks the button in three browsers. Without this file, `pnpm check` fails. | `save-button.test.ts` passes in Chromium, Firefox and WebKit, 8 of 8 times. Without it: "apps/docs/e2e/examples/save-button.test.ts is missing". |
| If the examples have `.html` markup, `selectors` of `swarupa-lint` reads it and checks them. | Unit tests with `.html` in ESLint, Oxlint and the command. A wrong selector in `save-button.ts` makes `pnpm check` fail. | `selectors.test.ts` has 7 cases with `.html`, in each of the three linters. With `a.gone`: "`a.gone` has .gone, which is not in index.html". `pnpm test:package`: 32 passed. |
| `pnpm check` fails when an example is missing, or when a public export has no API page. | Unit tests of the rules. Then delete the example, and add an export: both fail. | `examples.test.ts` and `api-pages.test.ts`. Without the folder: "link to a missing file: examples/save-button/". With a new export: "added() has no page docs/site/api/<group>/added.md". |
| `pnpm check` fails when an API page does not have its compulsory parts. | One unit test for each part and for the sequence. | `api-pages.test.ts` has a test for each part and for the sequence. Without the section: `"## Parameters" is missing`. |
