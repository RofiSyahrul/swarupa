# The browser test of the booking answer gives the same result in each run

**Status:** implemented. **Issue:** #103

The test sends the form, waits for the new address, and then checks the page. The browser changes the address before it has the full HTML. The accessibility check could thus start on a page without a `<body>`, and report that `main` and `h1` are missing.

## Decisions

1. **The test waits for the `load` event of the answer before its first check.** The page then has its full HTML, its CSS and its fonts. `page.waitForURL()` waits for the address and for `load` in one call.
2. **The wait is for both workshops.** The page for "bread" had the same problem. The width checks could also measure an empty page, and pass.
3. **Only the test changes.** The page is correct, and a retry hides an unstable test.

The user skipped both gates, and did not approve these decisions.

## Out of scope

- The same wait in `contact-form.test.ts`, because it already waits for the footer → not planned
- The time limit of 30 seconds, which many Firefox tests reach on a busy computer → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| The cause is known, with evidence. | A temporary test records the state of the page before the accessibility check, with and without the wait. | Without the wait, 37 of 40 checks in Chromium and 30 of 40 in WebKit started before the page was complete. Often the page had 1,743 characters and no `main`. The failed runs reported `landmark-one-main` and `page-has-heading-one`. With the wait, 0 of 40 started early in each browser. In Firefox, no check started early, also without the wait. |
| The test passes 200 of 200 times in Chromium, Firefox and WebKit. | `playwright test booking-form -g "basket” is correct" --repeat-each=200`, in each browser. Also 50 runs for “bread”. | “basket”: 200 passed in each of the three browsers. “bread”: 50 passed in each. Before the change, “basket” failed 31 of 50 times in Chromium and 9 of 50 in WebKit. Firefox failed 9 of 50 times, but with the time limit of 30 seconds on a busy computer. The new runs used three workers. |
