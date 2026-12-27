# A reader sees all pages of the guide and the API in one list

**Status:** implemented. **Issue:** #99
**ADRs:** [0012](../adr/0012-docs-in-markdown.md)

"Guide" and "API" in the header open the first page of their section, and the addresses above a page show the 404 page. Now `/guide` and `/api` list all pages of their section, and each parent address opens a useful page.

## Decisions

1. **`/guide` and `/api` are static Astro pages that make their lists from the Markdown.** A list in Markdown needs a change by hand for each new page. This issue corrects the sentence about Astro pages in ADR 0012. Its decision stays the same: the text of the documentation is plain Markdown.
2. **An index page has no left menu and no "On this page".** It looks like `/demos`: a title, a sentence, then a heading and a list for each group. The left menu would show the same links again.
3. **The titles are "Guide" and "API", as in the header.** The groups have the names and the sequence of the left menu.
4. **The search finds an index page by its title, its description and the names of its groups.** It does not use the text of the list. Else the index page is a result for the name of each function.
5. **The redirects come from the list of the sections in the code.** A new group then gets its redirect without more work. The status is 301, the default of Astro.
6. **The first page of a section has no link to the index page before it.** The header has this link.

The user approved all decisions, also the correction of the ADR.

## Design

The descriptions of the pages:

- **Guide:** "Learn Swarupa step by step, from the first component to how it works inside."
- **API:** "All functions of Swarupa in four groups. Each one has its own page with an example."

```
/start  /more                          → /guide#start  /guide#more
/api/setup  /api/signals  /api/page  /api/shared-values
                                       → /api#setup  /api#signals  /api#page  /api#shared-values
```

The list of `/demos` moves to `src/components/`, because two features use it now. The texts of the index pages and the redirects are in `src/lib/section-pages.ts`, outside `sections.shared.ts`, because the browser does not need them.

## Out of scope

- A sitemap and `llms.txt` → #98
- The mark of the left menu, which is not always fully visible → #97
- A test of the booking answer that can fail → #103
- Links to the index pages on the 404 page → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| `/guide` lists all pages of Start, Guide and More, with title and description. | Browser test: the groups and their links are equal to the Markdown files in `docs/site/`. Each link has its description. | `index-pages.test.ts`: "/guide lists all pages of its groups, with their descriptions". |
| `/api` lists all pages of Setup, Signals, Page and Shared values in the same form. | The same browser test for `/api`. | `index-pages.test.ts`: "/api lists all pages of its groups, with their descriptions". |
| `/start` and `/more` redirect to their group on `/guide`. | Unit test of the list of redirects. Browser test: each address opens the page, and the heading of the group is in view. | `section-pages.test.ts` has the six redirects. `index-pages.test.ts`: "/start opens its group on the index page", also "/more". An address with a slash at its end works too. |
| The four addresses of the API groups redirect to their group on `/api`. | The same tests. | `index-pages.test.ts`: the same test for the four addresses. |
| "Guide" and "API" in the header open the index pages. The header marks the section on the index page and on each of its pages. | Browser test: click each link, then a page in the list, and read `aria-current`. Unit test of `currentOf()`. | `index-pages.test.ts`: ""Guide" in the header opens /guide, and marks each page of the section", also for "API". It opens the first page of each group. `site-menu.shared.test.ts` has the rule. |
| "Get started" on the landing page still opens "Getting started". | Browser test in `shell.test.ts`. | `shell.test.ts`: ""Get started" and a link in a text move too". |
| A new page in `docs/site/` appears in its list without a change by hand. | Add a page for a short time, build the site, and find it in the list. | With a new file in `docs/site/guide/`, the new build had it in the list, and the test passed. After the file was deleted, the same build made the test fail. |
| The pages are correct on a phone and on a desktop, and useful without JavaScript. The search finds them. | `pages.test.ts` and `no-javascript.test.ts` open them at 320, 390 and 1,440 pixels. Browser test of the search. Look at the screenshots. | `pages.test.ts` and `no-javascript.test.ts` pass for both pages. `index-pages.test.ts`: "the search finds /guide, but not for the pages in its list", also for `/api`. The screenshots at 390 and 1,440 pixels, in light and dark, are correct. |

The browser tests run in Chromium, Firefox and WebKit. Two older tests can fail without this change, and they fail on `main` too: #97 and #103.
