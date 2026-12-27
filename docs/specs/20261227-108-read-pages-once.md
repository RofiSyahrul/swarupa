# A build reads the list of documentation pages one time

**Status:** implemented. **Issue:** #108
**ADRs:** [0012](../adr/0012-docs-in-markdown.md)

Seven files of the site read the list of documentation pages with the same code, so a build reads it 8 times for the routes. Now one function reads it, and all routes share the result. A reader of the site sees no difference.

## Decisions

1. **One shared function keeps the list, but only in the build.** In development, it reads the list each time, so that a changed Markdown file shows.
2. **The function has its own file.** The Node tests of `doc-pages.ts` cannot load `astro:content`.
3. **The search file keeps its own read.** It reads the pages while the collection loads, and adds the code of the examples. The Markdown files for LLMs call `getCollection()` for the full text, but they use the shared list. A build thus has one read for the routes and one for the search file.
4. **The function is `loadDocPages()` in `src/lib/load-doc-pages.ts`.** `readDocPages()` stays the pure function that makes the list from the Markdown.
5. **The function keeps the promise, and not the finished list.** Two routes that ask at the same time then share one read.
6. **The list, the fields of `DocPage` and its `headings` are `readonly`.** All routes share the list, so no route can change it. `readDocPages()` also freezes them, because no tool checks the types in an `.astro` file. A change there stops the build. The decision first had only the types, and the user approved the change after the review.
7. **A unit test permits only `load-doc-pages.ts` and `search-file.ts` to use `readDocPages()`.** Without it, a new route can add its own read, and nobody sees it.
8. **The number of reads, the built files and the development server have a manual check.** A permanent test needs one more full build, or a development server in CI. The risk is too small for this cost.

The user approved all decisions. The user skipped the approval of this spec.

## Out of scope

- One conversion of the Markdown for the `.md` files and `llms-full.txt` together → not planned
- A warning of Firefox that can make a browser test fail → #112

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A build reads the list of documentation pages one time for all routes. | Unit test of decision 7. In one build, each read writes a line to the log. The log has one line for the routes. | `load-doc-pages.test.ts`: "only the shared list and the search file read the pages from their Markdown". It failed with the old code. The log of one build has one read from `load-doc-pages` and one from `search-file.ts`. On `main` it has 8 for the routes. `doc-pages.test.ts`: "no route can change the list, because all routes share it". With `pages.reverse()` in `index.astro`, the build stopped with a `TypeError`. |
| In development, a changed title or a new page shows without a restart. | With the development server, add, change and delete a page. After each step, open the index page, the page and its Markdown. Also open `llms.txt`, `llms-full.txt` and the sitemap. | A new page, its changed title and its removal showed on each address without a restart. The results are equal to those of `main`. |
| The built site has the same files and the same content as before. | The files of a build of `main` and of the branch are equal. The browser tests pass. | 268 of 269 files are equal. The other file has a random key, which also differs between two builds of `main`. The browser tests pass: 653 in Chromium, 653 in Firefox, and 650 in WebKit with 3 skipped. An earlier run on a busy computer had timeouts. |
