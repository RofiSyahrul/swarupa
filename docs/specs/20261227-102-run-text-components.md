> **Superseded in part by [#147](./20261230-147-148-saved-and-abort-signals.md):** decision 10 (`draft-field` does not say if the browser refused the draft).

# A reader can use each component of the documentation

**Status:** implemented. **Issue:** #102
**ADRs:** [0001](../adr/0001-enhance-server-html.md), [0012](../adr/0012-docs-in-markdown.md)

Eleven components in the text of the documentation were only code, and most had no HTML. Each one becomes an example that the page runs and a browser test uses. One of them needs the full window, so it gets its own page.

## Decisions

### Own pages

1. **An example that needs the full window runs on its own page, `/examples/<name>`.** The documentation page shows its code, and a link to this page in place of the result. This issue adds a sentence about it to ADR 0012. Its decision stays the same.
2. **The own page has no header and no footer of the site.** The header of the site is sticky, and `page-header` is too. Two sticky headers do not show which one the example controls. Above the example are links to the documentation and to `/examples`.
3. **`index.html` of the example has the text to scroll.** The folder thus also works alone.
4. **`/examples` lists only the examples with their own page.** A list in the code of the site has their names. The other examples are on their documentation pages. The search finds `/examples`, but not an own page, because this has `noindex`.

### Examples with a server

5. **`user-search` sends a request at each change of its input, and the Worker answers after one second.** Fast typing thus stops requests, and a text counts them. The usual reason to stop a request is a search field.
6. **`/examples/user-search/users` answers only with JSON.** Without JavaScript, this example shows only its HTML, as the other examples do. The users are characters of the manga One Piece, because the user wants no names of real people. An answer has at most 10 of them, so the page does not become much longer.
7. **`contact-form` also works without its script.** The Worker answers at `/examples/contact-form/result` with a small page, as for the demo `booking-form`. The script reads only the status of the answer.
8. **The Worker refuses a message without an email address or a text.** The browser accepts a text of only spaces, so a reader can see both answers.

### Other examples

9. **The form of `password-fields` sends nothing, and its inputs have no `name`.** Without the script, the browser would else write a password into the address.
10. **`draft-field` says if it saved the draft.** With a blocked storage, its input still works. The text of the server is not a draft. A later text of the server can thus replace it.
11. **A `define()` in a code block of `docs/site/` is an error in `docs-check`.** A list in the check has the exceptions of the issue. An exception that no page needs is also an error, so the list can only become shorter.

The user approved decisions 1 to 8 and 11, and did not object to 9 and 10. The user asked for the page `/examples` in decision 4. The search and the links in it are details of the agent. The part about the text of the server in decision 10 comes from the review of the code. The user skipped the approval of this spec.

## Design

```
apps/docs/src/lib/own-pages.ts            the list of the examples with their own page
apps/docs/src/features/examples/          /examples, the frame of an own page, the two answers
apps/docs/src/pages/examples/page-header.astro
apps/docs/src/pages/examples/contact-form/result.astro     POST, a page
apps/docs/src/pages/examples/user-search/users.ts          GET ?name=…, JSON
```

`page-header` becomes smaller when the reader scrolls. A margin takes the space that it loses. Without it, the page becomes shorter. The browser then corrects the scroll position. The header thus changes its size again and again.

The base styles of the site get a rule for `<textarea>`, and a radio button no longer looks like a text field.

## Out of scope

- A page that lists all examples → not planned
- Radio buttons in `bindInput()` → #26
- An editor for the code of an example → #25
- A test of the landing page that can fail in WebKit → #105

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| Each component in the table of the issue is a folder in `examples/`, with its HTML. Its page runs it, and has no copy of its code. | `docs-check` requires the files, the page and the test of each folder. Its new rule finds a copy. | `docs-check`: "117 Markdown files are correct", with the 11 new folders. Before the change, its new rule reported the 13 components of these 11 examples. |
| A browser test uses each example as a user does, and checks the result that the reader sees. | `apps/docs/e2e/examples/<name>.test.ts` for the 11 examples, in three browsers. | The 11 files in `apps/docs/e2e/examples/` pass in Chromium, Firefox and WebKit. With a defect in the code, the tests of `user-search`, `page-header` and `color-page` failed. |
| Each example shows a result on the page. | The same tests read visible texts and states. Look at the screenshots. | `color-page.test.ts`: "the page shows the color that the field sent". The screenshots of the 11 results at 390 pixels in dark and at 1,440 pixels in light are correct. `pages.test.ts` checks both themes at both widths. |
| `contact-form` and `user-search` send real requests to the Worker. It stores nothing, and their code has no fake request. | Their browser tests wait for the answer of the built Worker, without a mock. Read the code of the two addresses. | `contact-form.test.ts`: "the server accepts a message, and the page stays open" gets the status 200 from the built Worker. `user-search.test.ts`: "the server finds the users, and nothing stops a single search". The code of the two addresses writes nothing. |
| A new search stops the old request, and the reader can see that. | Browser test: type two times. The browser reports the stopped request, and the text shows the number. | `user-search.test.ts`: "a new search stops the old request, and the page counts it". The browser reports the request `?name=a` as failed. Without `abort()`, the test failed. |
| `page-header` runs on `/examples/page-header`, with enough text to scroll. The documentation page has its code and a link. | Browser test: open the link, scroll, and change the width of the window. | `page-header.test.ts` has the scroll at three sizes and the change of the width. "The size changes one time near the limit" failed without the margin. |
| The own page has a link back, and `noindex`. | `own-pages.test.ts` in `apps/docs/e2e/`. | `own-pages.test.ts`: "the own page has a link back and "noindex", and not the header of the site". |
| The text around each example explains its important lines. | A new agent reads each section and its example, and names each important line without an explanation. | A new agent found five important lines without an explanation, and two false sentences. The text or a comment now has them. |
| No other page has a full component in its text. | Unit tests of the rule in `docs-check`, and `pnpm check`. | `components.test.ts` has five tests of the rule, and `pnpm check` runs it on all pages. |
| `/examples` lists the examples with their own page (decision 4). | Browser test: the list, the links in both directions, and the search. | `own-pages.test.ts`: "/examples lists only the examples with their own page" and "the search finds the list, and not the own page". |

The full run in the three browsers had 1,925 passed, 3 skipped and 4 failed. Three were one mistake in a new test. After the correction, this file passed 96 of 96 times. The fourth is #105, which fails on `main` too.
