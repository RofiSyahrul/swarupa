# A saved signal has the newest value after the Back button

**Status:** planned. **Issue:** #170
**ADRs:** [0008](../adr/0008-size-and-dependencies.md), [0013](../adr/0013-browser-support.md), [0016](../adr/0016-stable-api.md)

After the Back button, a browser can show a page as the user left it. A saved signal on this page then kept its old value, when a later page of the same tab changed it. Firefox and Safari had this problem. Chrome sends the event `storage` after it shows the page again. Now the signal reads the storage again when the page comes back.

The user approved all decisions, and skipped gate 2.

## Decisions

1. **The signal reads the storage again at the event `pageshow`, and at each event `storage`.** Firefox and Safari send no event `storage` for the changes of a later page.
2. **The signal changes only when the text in the storage is different from the last text that it knows.** This replaces the check of the key, which saves bytes. `parse` also does not run again without a change.
3. **A value that the storage refused stays after the Back button.** It goes away when another page changes the saved text, because that value is newer.
4. **After a write, the signal reads the text back from the storage.** It then knows if the storage accepted the value, also when a storage of the author refuses it without an error.
5. **If the storage throws an error at a later read, the signal keeps its value.** Before, the value became `null`. JSON that is not correct, and an error in `parse`, still give `null`.
6. **The documentation has a smaller limit: `sessionStorage` in Firefox.** There, `getItem()` itself returns the old text on the page that comes back ([Firefox bug 1868833](https://bugzilla.mozilla.org/show_bug.cgi?id=1868833)). The library cannot correct this.
7. **The browser test uses its own server, and turns on the page cache of Firefox.** Playwright turns this cache off. A normal test thus loads the page again, and does not find the problem. Playwright also loses its connection to the page that comes back, so the page sends its value to the server.
8. **The bytes come from two small changes without a change of behavior.** `visible.ts` copies a set directly, and `bind-input.ts` asks its scope if it stopped.
9. **The changeset is a `patch`.** The behavior is a correction, and the public API stays.

## Out of scope

- The newest value of `sessionStorage` after the Back button in Firefox → not planned
- Two calls with the same key on one page that follow each other → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| In Firefox, page A shows the value from page B after the Back button. | Browser test in `saved-signal.test.ts` with the page cache of Firefox, and one run by hand in the release of Firefox | |
| A value that the storage refused stays. | Unit test and browser test | |
| Decision 2: without a change, `parse` does not run again. | Unit test that counts the calls | |
| Decision 4: a storage that refuses a value without an error does not remove it. | Unit test | |
| Decision 5: an error of the storage at a later read keeps the value. | Unit test | |
| The behavior in Safari is tested on a real device or computer. | A page that drives itself, in Safari on macOS, with `main` and with the change | |
| The limit goes away from the page of `savedSignal()`. | Review of `saved-signal.md` | |
| The full browser code has less than 5,120 bytes. | `pnpm size` | |
