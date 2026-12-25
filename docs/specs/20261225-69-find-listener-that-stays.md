# The benchmark finds a listener that stays after the removal

**Status:** implemented. **Issue:** #69
**ADRs:** [0011](../adr/0011-honest-benchmarks.md)
**Supersedes:** [The benchmark measures HTML enhancers in Chrome](./20261225-12-benchmark-html-enhancers.md) decision 8

The benchmark compared only the text of a removed counter. A library can stop the update of the text and leave its listener on the document. The case "Remove 1,000 components" then had a time that is too short. The runner now counts the listeners. The user approved the decisions, and skipped the approval of this spec.

## Decisions

1. **The runner asks Chrome for the listeners with `getEventListeners()`, a function of its developer tools.** A wrapper around `addEventListener()` would add work to the measured time.
2. **The check runs in the page, immediately after both times stop.** It is in the same call as the case, so a library gets no time for a late cleanup.
3. **Each `add-all` listener that stays is an error, also one that all counters share.** The page has no counter that needs it.
4. **The check looks at the document and the window.** A listener on the window can also get an event of the document, in the capture phase.
5. **The new check replaces the text check of removed counters.** A removed counter can react to the event only through a listener on one of these two targets. The old check also compared the text of removed rows. The method did not promise this, and it ends.
6. **The test library `silent` leaves two listeners that change nothing on the page.** One is on the document, and one is on the window. The test library `leaking` stays, and must also fail.
7. **The error names the library, the case and the number of listeners.**
8. **The README says what the check finds and what it does not find.**

## Out of scope

- Listeners for other events, timers and observers that stay → not planned
- The cleanup of removed rows → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| After "Remove 1,000 components", a listener for `add-all` on the document is an error with the library and the case. | `enhancers.test.ts` compares the full error of `leaking` and `silent`. A full run of the real libraries has no error. | `enhancers.test.ts`: "the listeners that the library "leaking" leaves are an error" and the same test for `silent` pass. A full run with Chrome 159 on an Apple M2 ended with "All libraries passed the check of each case". It had 12 cases, 7 libraries and 25 rounds, and no number was impossible. |
| A test library that leaves a listener without an effect on the page fails. | `enhancers.test.ts`: `silent` fails. It passes with the old check. | `silent` fails with "After the case, the page has 2 listeners for "add-all", expected 0". The runner of `origin/main` measured `silent` without an error. |
| The check is not a part of the measured time. | The code reads both times before it counts, and nothing wraps `addEventListener()`. | `page.ts` reads both times, and then calls `checkListeners()` in the same task. By hand: a library that removes its listeners in a later task fails with 1,000 listeners. |
| `benchmarks/enhancers/README.md` says what the check finds. | A person reads "A round" and "What it does not measure". | Step 5 of "A round", and "Other work that stays after the counters leave". |
