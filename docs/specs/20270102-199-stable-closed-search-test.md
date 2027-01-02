# The browser tests close the search in each browser

**Status:** implemented. **Issue:** #199

The test "Enter opens no page when the reader closes the search before the answer" sometimes waited for a response that never came. The page itself cancelled the request, because the test did not close the search in Chromium and Firefox. The test now closes it in each browser.

The test "it keeps the header, marks the new page and announces its title" had the same wrong step. It passed, but with an open dialog in Chromium and Firefox. The user added it to the issue after the first review.

The user approved decisions 1 to 3, and skipped the approval of this spec. Decision 4 is a detail of the agent.

## Decisions

1. **The test closes the search with the button "Close", and not with Escape.** In Chromium and Firefox, the first Escape in a search field with text only empties the field. The button closes the dialog in each browser, and the text stays.
2. **The test checks that the dialog is hidden before the answer comes.** If the dialog stays open, the test fails at this step, and the reason is clear.
3. **`search.client.ts` does not change.** The browser empties the field. The search then correctly cancels the request for the old text.
4. **Both tests use the function `closeSearch()` of the test file.** It has the click on the button and the check of decision 2, so the two tests cannot differ.

## Design

The cause, in Chromium and Firefox:

1. Escape empties the field, and the dialog stays open.
2. The event `input` starts the timer of the search, which waits 150 ms.
3. The new search runs the effect again, and `getAbortSignal()` cancels the old request.
4. If the answer needs more than 150 ms, the test waits for it until the time limit.

WebKit closes the dialog at the first Escape, so nothing cancels the request there.

The old test waited 300 ms and then read the address. On a busy computer, the address can change later. The test now waits for the message in the closed dialog, and then counts the events `astro:before-preparation`. The router sends this event when it starts to open a page.

## Out of scope

- A test of a text that changes before the answer. The old test did this by accident, and only when the answer was fast → not planned
- The rule of `/dev` that first made the second test a separate issue → #208

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The issue or the pull request names what cancels the request. | A temporary test records the events, the field, the dialog and each `abort()` in the three browsers. The pull request has the result. | In Chromium 161 and Firefox 162, `abort()` came 150 to 153 ms after Escape, with an empty field and an open dialog. With an answer after 400 ms, the request failed with `net::ERR_ABORTED` and `NS_BINDING_ABORTED`. In WebKit 27.2, the dialog closed and the request ended normally. |
| The test passes 30 of 30 times in each of the three browsers. | `playwright test shell -g "before the answer" --repeat-each=30` | `90 passed`, 30 for each browser. Also `90 passed` with 8 workers. |
| The test fails if `search.client.ts` does not check that the dialog is open. | Remove `!dialog.open` for a short time. Build the site. Run the test 30 times in each browser, with 8 workers. | `90 failed`, each with one event of the router. The old test passed 5 of 5 times in Chromium and in Firefox. With the new steps and the old wait of 300 ms, 10 of 90 runs passed. |
| The test of the header checks that the dialog is hidden before it goes back, and passes in the three browsers. | `playwright test shell -g "keeps the header" --repeat-each=30`. Also run it one time with Escape and the check of the dialog. | `90 passed`, 30 for each browser. With one Escape and the check, it failed in Chromium and Firefox, and passed in WebKit. |
