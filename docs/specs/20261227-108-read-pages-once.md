# A build reads the list of documentation pages one time

**Status:** planned. **Issue:** #108
**ADRs:** [0012](../adr/0012-docs-in-markdown.md)

Seven files of the site read the list of documentation pages with the same code, so a build reads it 8 times for the routes. Now one function reads it, and all routes share the result. A reader of the site sees no difference.

## Decisions

1. **One shared function keeps the list, but only in the build.** In development, it reads the list each time, so that a changed Markdown file shows.
2. **The function has its own file.** The Node tests of `doc-pages.ts` cannot load `astro:content`.
3. **The search file keeps its own read.** It reads the pages while the collection loads, and adds the code of the examples. The Markdown files for LLMs call `getCollection()` for the full text, but they use the shared list. A build thus has one read for the routes and one for the search file.
4. **The function is `loadDocPages()` in `src/lib/load-doc-pages.ts`.** `readDocPages()` stays the pure function that makes the list from the Markdown.
5. **The function keeps the promise, and not the finished list.** Two routes that ask at the same time then share one read.
6. **The list, the fields of `DocPage` and its `headings` are `readonly`.** All routes share the list, so no route can change it. There is no `Object.freeze()`, because the type check finds the mistake.
7. **A unit test permits only `load-doc-pages.ts` and `search-file.ts` to use `readDocPages()`.** Without it, a new route can add its own read, and nobody sees it.
8. **The number of reads, the built files and the development server have a manual check.** A permanent test needs one more full build, or a development server in CI. The risk is too small for this cost.

The user approved all decisions. The user skipped the approval of this spec.

## Out of scope

- One conversion of the Markdown for the `.md` files and `llms-full.txt` together → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A build reads the list of documentation pages one time for all routes. | Unit test of decision 7. Write a line to the log for each read, build one time, and count the lines. | |
| In development, a changed title or a new page shows without a restart. | Start the development server. Add, change and delete a page, and open the index page, the page, its Markdown, `llms.txt`, `llms-full.txt` and the sitemap after each step. | |
| The built site has the same files and the same content as before. | Build `main` and the branch, and compare all files. The browser tests pass. | |
