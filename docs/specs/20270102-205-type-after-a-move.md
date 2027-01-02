# A user can type after a row moved

**Status:** implemented. **Issue:** #205
**ADRs:** [0005](../adr/0005-lists-use-server-rows.md), [0008](../adr/0008-size-and-dependencies.md), [0013](../adr/0013-browser-support.md)

A row that moves keeps the focus in its field, but two browsers have a defect in `moveBefore()`. Chrome 133 to 146 then loses the typed text. Firefox takes the focus from a `<textarea>`. Now `each()` corrects the second defect, and "Limits" names the first one.

The user approved decisions 1 to 6 in the chat, and skipped gate 2.

## Decisions

1. **"Limits" names the defect of Chrome 133 to 146, and the code does not correct it.** A correction needs 51 bytes or more. It cannot work for `email` and `number` inputs, because the browser does not give their selection. Chrome 147 is correct.
2. **The browser test does not type in Chromium 133 to 146, and says why.** It still checks the focus there. The rule for old browsers will select one of these versions later. The test would then fail without a defect in Swarupa.
3. **`each()` gives the focus back when `moveBefore()` loses it.** This is the defect of `<textarea>` in Firefox. The issue did not name it, and the user added it to this work.
4. **`each()` calls `focus()` only if the row had the focus, and the list does not have it after the move.** An element in the row can take the focus during the move, and keeps it. Also, a call after each move makes the browser calculate the layout each time. In Chromium, to reverse 1,000 rows then took 173 ms instead of 10 ms.
5. **`focus()` does not scroll the page.** In Chromium, `moveBefore()` itself scrolls to a field with the focus, so the test of this decision does not run there.
6. **ADR 0005 gets this exception.** In a browser without `moveBefore()`, a row that moves still loses the focus.
7. **Small simplifications without a change of behavior give the necessary bytes.** The limit of ADR 0008 stays.
8. **The correction also works for a list in a shadow root.** `document.activeElement` is the host there, so `each()` asks the root of the list.

The review added the two conditions of decision 4, the exception in decision 5, and decision 8.

## Out of scope

- Typed text in a row that moved in Chrome 133 to 146 → not planned
- A `<textarea>` in a shadow root inside a row, in Firefox: it loses the focus, or the first field gets it with `delegatesFocus`. A check needs 1 byte more than the limit permits, and "Limits" of `each()` names the case → not planned
- The selection in a `contenteditable` element after a move → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says which versions of Chromium have the problem. | "Limits" and the page of `each()` name Chrome 133 to 146. A direct call of `moveBefore()` in Chrome 133 to 151 shows the first and the last version. | Both pages have the text at 390 and 1440 px, in light and dark. With a direct call, typed text was lost in each version from 133 to 146. It was not lost in 147 to 151, 155, 161 and 162. Edge was not tested. |
| In these versions, a user can type in the input of a row that moved, or "Limits" names the problem and the versions. | The built pages show the text. The test "a row that moves keeps the focus and the selection of its `<input>`" is skipped in Chrome 146 and passes in Chrome 147. | Chrome 133 and 146: the typing is skipped, and the focus is correct. Chrome 147: passed. Before the skip, the test failed in 133 and 146. |
| If the code changes, a browser test proves it in an affected version. | "a row that moves keeps the focus and the selection of its `<textarea>`", and the tests in "the focus after a move". Without decision 3, they fail in Firefox 162. | Passed in Firefox 162.0.1, the build of Playwright. Without the correction, 3 tests failed there. `pnpm test:affected`, with #211 and #207 from `main`: 964 passed, 10 skipped. The size is 5,119 bytes, the maximum. |
