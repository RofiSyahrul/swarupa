# The browser test for a closed search gives the same result in each run

**Status:** planned. **Issue:** #199

The test "Enter opens no page when the reader closes the search before the answer" sometimes waited for a response that never came. The page itself cancelled the request, because the test did not close the search in Chromium and Firefox. The test now closes it in each browser.

The user approved the decisions, and skipped the approval of this spec.

## Decisions

1. **The test closes the search with the button "Close", and not with Escape.** In Chromium and Firefox, the first Escape in a search field with text only empties the field. The button closes the dialog in each browser, and the text stays.
2. **The test checks that the dialog is hidden before the answer comes.** Without this check, the test can pass with an open dialog.
3. **`search.client.ts` does not change.** The browser empties the field. The search then correctly cancels the request for the old text.

## Design

The cause, in Chromium and Firefox:

1. Escape empties the field, and the dialog stays open.
2. The event `input` starts the timer of the search, which waits 150 ms.
3. The new search runs the effect again, and `getAbortSignal()` cancels the old request.
4. If the answer needs more than 150 ms, the test waits for it until the time limit.

WebKit closes the dialog at the first Escape, so nothing cancels the request there.

## Out of scope

- A test of a text that changes before the answer. The old test did this by accident, and only when the answer was fast → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The issue or the pull request names what cancels the request. | A temporary test records the events, the field, the dialog and each `abort()` in the three browsers. The pull request has the result. | |
| The test passes 30 of 30 times in each of the three browsers. | `playwright test shell -g "before the answer" --repeat-each=30` | |
| The test fails if `search.client.ts` does not check that the dialog is open. | Remove `!dialog.open` for a short time, build the site, and run the test 10 times in each browser. | |
