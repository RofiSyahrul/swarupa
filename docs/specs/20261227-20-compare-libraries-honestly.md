# A reader can see when Swarupa is the wrong choice

**Status:** implemented. **Issue:** #20
**ADRs:** [0011](../adr/0011-honest-benchmarks.md), [0012](../adr/0012-docs-in-markdown.md), [0013](../adr/0013-browser-support.md)

The recorded results are only JSON files, and the limits are on many pages. The site gets three pages: the benchmarks, a comparison with other libraries, and the limits.

## Decisions

### Pages

1. **The pages are Markdown in `docs/site/more/`: `comparison.md`, `benchmarks.md` and `limits.md`.** They come after "How it works" in the group "More", because the header has no space for a new link.
2. **A link to a result file on its own line becomes the charts of this file.** Examples work in the same way. Only the charts are Astro, as ADR 0012 says. On GitHub, the link opens the JSON file.
3. **The links that exist go to the new pages.** "Compare libraries" on the landing page opens the comparison, and "Known limits" in the footer opens the limits. "How it works" and the README of `swarupa` link to the benchmark page.

### Benchmarks

4. **Each case has one group of bars with all libraries, the shortest bar first.** A bar has the script and the layout. The bar of Swarupa is sandalwood, and the others are gray. Its name is also bold, because color is not sufficient. Each bar has its number as text.
5. **The losses come first.** The groups are "Another library is faster", "Only plain JavaScript is faster" and "Swarupa is the fastest". The signals have no plain JavaScript, so they have two groups. A title also names the memory if its group has such a case. The code puts each case in its group.
6. **A loss is each lower median, also by 1%.** For `enhancers`, this is the script time or the time with layout. [#79](./20261227-79-record-with-warm-up.md) uses the same rule.
7. **The sizes, versions, computer, browser or Node, date and commit also come from the files.**
8. **The charts are static HTML and SVG, without a script.** The function that reads a result file is separate from them, because #98 makes tables from the same results.
9. **The Markdown has a short reason for each lost case, without a measured number.** A test fails if a lost case has no reason, or if a case with a reason is not lost. It also fails for a digit in the text, except in the name of a case. New results thus cannot leave an old list.
10. **`/benchmark` also reads the comparison page after new results.** That page can say "the least memory", and no test can check this.

### Comparison

11. **A table compares the features of Swarupa, Alpine, Stimulus, Catalyst, Lit and petite-vue.** Each claim comes from the documentation of the library, and the page links to it.
12. **The page says when each one is the better choice.** It says this also for htmx, a framework that renders, a signal engine and plain JavaScript. These four have only text. ADR 0011 keeps htmx out of the benchmarks, and not out of this text.

### Limits

13. **The features that will not come are only the ones that an ADR, a spec or `AGENTS.md` decided.** "Design" has the list. The page does not mention a router or an HTTP client, because nobody decided about them.
14. **Each known limit is one line with a link to the page that explains it.** Each fact keeps one place, as [#18](./20261226-18-guides-and-api-pages.md) says.
15. **File inputs are a known limit, and not a feature that will not come.** A script can only clear the `value` of a file input, but `bindInput()` writes in both directions. The guide "Forms" gets this reason and runs the example `photo-form`, which uses `on()`. The API page of `bindInput()` gets the reason and a link to the example.

### Tables

16. **The header row and the first column of each table in the Markdown stay visible.** CSS keeps the column. The header row needs a small component, because the area that scrolls to the side also catches `position: sticky`. It puts a copy of the row over the real one. The copy is only for the eyes, so a screen reader gets the row one time.
17. **A first column that is wider than half of the area does not stay.** The others then have too little space, for example on a phone. Without JavaScript, the table only scrolls, because CSS cannot compare these widths.

The user approved decisions 4, 9 and 10 with the spec, and all others before it. The user asked for the folder `photo-form` and for decision 16 in the review of the pull request. Decision 17 is a detail of the agent.

## Design

| It will not come | Reason |
|---|---|
| Templates in JavaScript, a virtual DOM, rendering into shadow DOM | The server writes the HTML ([0001](../adr/0001-enhance-server-html.md)) |
| Components as classes | The library owns the lifecycle ([0001](../adr/0001-enhance-server-html.md)) |
| `batch()` | Effects always wait, so it would do nothing ([0004](../adr/0004-own-signals.md)) |
| Polyfills and older browsers | They cost size for all users ([0013](../adr/0013-browser-support.md)) |
| Runtime dependencies, or a size of 5 KB or more | The limit is a promise ([0008](../adr/0008-size-and-dependencies.md)) |
| A guarantee that the parent starts first | Two scripts can load in each sequence ([0007](../adr/0007-inject-returns-a-signal.md)) |
| A special attribute to find elements | Most elements have a tag or a class ([0003](../adr/0003-find-elements-with-selectors.md)) |
| CommonJS | The browser and the bundlers use modules ([0009](../adr/0009-esm-and-rolldown.md)) |
| A promise of support | The goals are good engineering and the projects of the maintainer |

```
apps/docs/src/features/docs/benchmark-results/
  benchmark-results.astro   the charts of one file
  benchmark-results.ts      reads a file, and puts the cases in groups
```

## Out of scope

- `llms.txt`, and the medians as Markdown tables → #98
- The index pages `/guide` and `/api` → #99
- Groups of radio buttons and checkboxes in `bindInput()` → #26
- Folders in `examples/` for the older components in the text of the pages → #102
- New recorded results → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The benchmark page reads the recorded results. No number is in its text by hand. | Browser test: each number on the page is equal to the one in the JSON file. Unit test: no digit in the Markdown outside the names of the cases. A typed number makes it fail. | `benchmarks.test.ts` in `e2e/`: "the page shows each result of enhancers, with the losses first", and the same for `signals`, in three browsers. With two names swapped, it failed. "the page has a number only in the name of a case" failed with a typed "10%". |
| The page shows the cases that Swarupa loses. | Unit tests of the groups, also with a loss of 1% and a loss only with layout. Browser test: all cases of both files are on the page, with the losses first. Unit test: the reasons are for exactly the lost cases. | "the cases that Swarupa loses come first, and a loss is each lower median". "the page has a reason for exactly the cases of enhancers that Swarupa loses" failed without a reason, and with one for a case that Swarupa wins. The page has 11 of 12 and 8 of 13 lost cases. |
| The comparison says when another library is the better choice. | A person reads the page: each of the nine choices of decision 12 has its advice. Open the source of each claim one time. | The page has a section for each of the nine choices. All addresses of other projects answered with 200. A review with the source code found two wrong claims, about petite-vue and about removed listeners. Both are correct now. |
| The limits page has the supported browsers, the known limits and the features that will not come, with reasons. | A person compares the page with the table in "Design", and with the limits of the API pages. | A new subagent compared the page with the ADRs, the API pages and the source. The nine features are the same as in "Design". It found one limit without a link, and "Getting started" now explains it. |
| The new pages and the changed links work (decisions 1 to 3 and 15). | `pages.test.ts` and `no-javascript.test.ts` open the pages in three browsers, in both themes, at 320, 390 and 1440 pixels. Browser test of the two links. Run the example for a file input in a browser. | `pnpm test:browser`: 1,665 passed, 3 skipped. "the page links to the comparison, the benchmarks and the limits". `photo-form.test.ts`: "the text follows the selected file, and the button removes the selection". A script that writes the `value` gets an `InvalidStateError`. |
| The first row and column stay visible (decisions 16 and 17). | `tables.test.ts` in three browsers, at 390 and 1440 pixels: the position below the menus, the columns after a scroll to the side, the end of the table, the focus, and a page without JavaScript. | All tests of `tables.test.ts` pass in the three browsers. The tests of the end of the table and of the focus failed with the first version of the component. |
| `/benchmark` names both pages (decision 10). | A new subagent gets new results, and its plan includes both pages. | The plan of the subagent removed the old reason, and the sentence about the least memory from the comparison. It also said that no test finds that sentence. |
