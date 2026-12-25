# A list stays correct after an error in the cleanup of a row

**Status:** planned. **Issue:** #58
**ADRs:** [0005](../adr/0005-lists-use-server-rows.md)

When `reportError()` throws an error, an error in the cleanup of a row stops the change of the list. The row stays in the list without its work, and the other rows do not change. Now the list completes the change. In a browser, `reportError()` does not throw, so this is a problem of tests.

The user skipped both gates. The user did not approve these decisions one by one.

## Decisions

1. **The list completes the full change, then the caller gets the error.** The rows that must leave stop, their elements go away, and new rows start. The issue asks that the error does not change what happens to the list.
2. **If more than one call of `reportError()` throws, the caller gets the first error.** This is decision 2 of [#37](./20261225-37-run-all-cleanups.md).
3. **The rows that leave stop before a new row starts, in the sequence of the list.** This is the sequence of today.
4. **There is no changeset.** #23 adds the tool for changesets.

## Out of scope

- The tool for changesets → #23
- `reportError()` can get the same error again from an outer scope, when it throws → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| After an error in the cleanup of a row, a new item with the same key starts its row again. | `errors.test.ts`: the item goes away and returns. The setup of its row runs again. | |
| After an error in the cleanup of a row, the other rows that must leave stop in the same change. | `errors.test.ts`: two rows leave and one row comes in one `flush()`. The page then has the correct rows. The caller gets the first error. | |
| Tests prove both with a `reportError()` that throws. | The new tests fail without the change, and pass with it. | |
