# A search engine finds each page, and an LLM reads the documentation as text

**Status:** implemented. **Issue:** #98
**ADRs:** [0011](../adr/0011-honest-benchmarks.md), [0012](../adr/0012-docs-in-markdown.md)

A search engine finds the pages only through links, and an LLM tool gets HTML with menus. The build now also makes a sitemap, `robots.txt`, a Markdown file for each documentation page, `llms.txt` and `llms-full.txt`.

## Decisions

### Search engines

1. **The sitemap has exactly the pages without `noindex`.** On the live site, the 404 page, the own page of an example ([#102](./20261227-102-run-text-components.md) decision 4) and the two answers to a form keep `noindex`. The issue first said "only the 404 page", and the user corrected it. A preview has the same sitemap.
2. **`SITE_PREVIEW=true` marks the build for a preview, and each page then has `noindex`.** Without the variable, a build is for the live site. If somebody forgets it, a preview can be in a search result. The opposite default could remove the live site from the search engines without a sign.
3. **The sitemap has no `lastmod`.** A build from a shallow Git checkout does not know the correct date.
4. **The sitemap and the social images use one list of all pages, `src/site-pages.ts`.** A browser test compares the sitemap with the built pages, so it finds a page that is not in the list.
5. **`robots.txt` is the same for a preview and the live site.** A crawler that cannot open a page does not see its `noindex`.

### Markdown

6. **A link to a documentation page, or to a section of the same page, opens its Markdown, with the full address.** An LLM can thus follow it and stay in plain text. A link to a demo opens the HTML page, and a link to another file of the repo opens GitHub.
7. **An example becomes its title and its files as named code blocks.** An example with its own page also gets a link to this page. The commands are only for npm, as in the source.
8. **The benchmarks become one table for each group, with the losses first.** A row is a case, a column is a library, and a cell is `1.00 ms (2.00 with layout)`. The facts of the run come after the tables. A sentence before them says that the site shows charts, because the text of the page explains bars.
9. **The site changes only the links, examples and results, and keeps all other text of the source.** The Markdown parser of the site gives their positions. The Markdown and the HTML page thus always agree about what is a link.

### Files for LLMs

10. **`llms.txt` has the groups of the menu.** The description of a link is the first paragraph of its page. A heading also has the name of the section, such as "API: Setup", because the groups have short names.
11. **`llms-full.txt` is the Markdown of all pages in the sequence of the menu.** The address of each page is above it. An example repeats if two pages show it, so each page is complete.
12. **The footer has the link "Text for LLMs" to `/llms.txt`.** Without the link, a reader cannot know the address.

The user approved all decisions except 9, which is a detail of the agent. The user skipped the approval of this spec.

## Design

```
apps/docs/src/site-pages.ts                       all pages with their title, description and address
apps/docs/src/features/docs/plain-markdown.ts     the Markdown of one page
apps/docs/src/features/docs/llms.ts               llms.txt and llms-full.txt
apps/docs/src/pages/                              sitemap.xml, robots.txt, [...slug].md, llms.txt, llms-full.txt
```

`isHidden` moves from the markup to the data of a page, so the page and the sitemap read the same value.

## Out of scope

- The HTTP headers of the text files: the canonical `Link`, `noindex` for a preview, and the charset → #21
- The value of `SITE_PREVIEW` in the build of a preview → #21
- JSON-LD, Markdown from the `Accept` header, an MCP server, and a button to ask an AI → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `/sitemap.xml` has the full address of each public page, and not the 404 page. | Browser test: its addresses are equal to the built pages without `noindex`. | `text-files.test.ts`: "the sitemap has each page without "noindex", and only these". Without `/cities` in the list, it failed. |
| `/robots.txt` permits all crawlers, and has the address of the sitemap. | Browser test of the file. | `text-files.test.ts`: "robots.txt permits all crawlers, and has the address of the sitemap". |
| Each page from `docs/site/` also has a Markdown address. | Browser test: each file in `docs/site/` has an address with `.md`, and it answers with its text. | `text-files.test.ts`: "each page of the documentation has Markdown with links that work", for the 36 pages. |
| The Markdown has the code of the examples. | Unit test. Browser test: each file that a page shows in a tab is in its Markdown. | `plain-markdown.test.ts`: "an example becomes its title and its files". `text-files.test.ts`: "the Markdown of a page has each file that the page shows in a tab". |
| The Markdown of the benchmark page has the medians as tables. | Unit test of the tables. Browser test: each case and each number of the result files is in the tables. | `plain-markdown.test.ts`: "recorded results become tables, with the losses first". `text-files.test.ts`: "the Markdown of the benchmarks has each recorded median in a table", also with the sizes and the two levels of a time. |
| Links between pages work in the Markdown. | Browser test: open each address of the site in each Markdown file. No relative link stays. | `text-files.test.ts`: the same test as for the addresses. With links to the HTML pages, it failed. |
| `/llms.txt` has the name, a summary, and a link with a description to each page. | Unit test of the form. Browser test: the links are equal to the files in `docs/site/`. | `llms.test.ts`: "llms.txt has the name, a summary and the pages in the groups of the menu". `text-files.test.ts`: "llms.txt has a link with a description to the Markdown of each page". |
| `/llms-full.txt` has the text of all pages. | Browser test: it contains the Markdown of each page. | `text-files.test.ts`: "llms-full.txt has the Markdown of each page". |
| Each documentation page has a `<link rel="alternate" type="text/markdown">`. | Browser test: the address is the one of its Markdown. | `text-files.test.ts`: "only a page of the documentation names its Markdown". Without the element, it failed. |
| A build for a preview has `noindex` on each page. A build for the live site has it only on the pages of decision 1. | Browser test for the live build. Build one time with `SITE_PREVIEW=true`, and read each page, also those from the Worker. | Live build: the test of the sitemap, and `pages.test.ts`. With `SITE_PREVIEW=true`, all 45 HTML files have `noindex`, and also `/cities`, `/demos/table` and `/demos/tasks` from the Worker. |
| A new page in `docs/site/` appears in all files without a change by hand. | Add a page for a short time, build the site, and find it in each file. | With a new file in `docs/site/guide/`, the build had it in `sitemap.xml`, `llms.txt`, `llms-full.txt` and its own `.md` file. |
| The addresses use `SITE_URL`. | Build one time with another `SITE_URL`, and look for the old address in the text files. | With `SITE_URL=https://preview.example`, no built file had the address `localhost:4521`. |
| The footer has the link (decision 12). | Browser test: click it. | `text-files.test.ts`: ""Text for LLMs" in the footer opens llms.txt". The screenshots of the footer at 390 and 1,440 pixels, in light and dark, are correct. |

The full run in Chromium, Firefox and WebKit had 1,956 passed and 3 skipped.
