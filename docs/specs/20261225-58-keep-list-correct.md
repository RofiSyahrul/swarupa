# A list stays correct after an error in a row

**Status:** implemented. **Issue:** #58
**ADRs:** [0005](../adr/0005-lists-use-server-rows.md)

When `reportError()` throws an error, an error in the cleanup of a row stops the change of the list. The row stays in the list without its work, and the other rows do not change. An error in the setup of a new row also stops the change. Now the list completes the change. In a browser, `reportError()` does not throw, so this is a problem of tests.

The user skipped both gates. During the build, the user added the error in a setup to this issue (decision 5). The user did not approve the other decisions.

## Decisions

1. **The list completes the full change, then the caller gets the error.** The rows that must leave stop, their elements go away, and new rows start. The issue asks that the error does not change what happens to the list.
2. **If more than one call of `reportError()` throws, the caller gets the first error.** This is decision 2 of [#37](./20261225-37-run-all-cleanups.md).
3. **The rows that leave stop before a new row starts, in the sequence in which they started.** This is the sequence of today.
4. **There is no changeset.** #23 adds the tool for changesets.
5. **An error in the setup of a new row does not stop the change either.** The rows after it come on the page and start. The row that fails stays on the page without its work, as in a browser. In the first run of `each()`, the error then stops the component and all its rows, as [#37](./20261225-37-run-all-cleanups.md) says.

## Out of scope

- The tool for changesets → #23
- `reportError()` can get the same error again from an outer scope, when it throws → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| After an error in the cleanup of a row, a new item with the same key starts its row again. | `errors.test.ts`: the item goes away and returns. The setup of its row runs again. | The test "a row starts again after an error in its cleanup …" passes. In Chromium 161, Firefox 162 and WebKit 27.2, the row that returned answered a click. With the build of `main`, it did not. |
| After an error in the cleanup of a row, the other rows that must leave stop in the same change. | `errors.test.ts`: two rows leave and one row comes in one `flush()`. The page then has the correct rows. The caller gets the first error. | The test "a list completes its change after errors in cleanups …" passes. In the same browsers, both rows left in the same change. With the build of `main`, both stayed on the page. |
| After an error in the setup of a row, the rows after it come on the page in the same change, and their setups run. | `errors.test.ts`: two of three new rows fail. The page then has all rows. The caller gets the first error. | The test "a list completes its change after errors in setups …" passes. In the same browsers, the row after the broken one came on the page and answered a click. With the build of `main`, it did not come. |
| Tests prove each with a `reportError()` that throws. | The new tests fail without the change, and pass with it. | With the source of `main`, the 3 new tests failed. With the change, all 398 tests of the repo pass. The 97 browser tests and the 32 package tests pass too. The size was 3,971 bytes and is 3,992 bytes. |
