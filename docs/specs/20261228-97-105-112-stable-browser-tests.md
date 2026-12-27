# The browser tests of the site give the same result in each run

**Status:** implemented. **Issues:** #97, #105, #112

Three browser tests of the site could fail without a change of the code. Each had a different cause. In #97, the page was wrong. In #105 and #112, only the test was wrong.

## Decisions

1. **The two menus scroll one pixel further than the edge of the mark.** Chromium and WebKit round a scroll position to a full pixel. This can hide a part of the mark. Rounding never takes more than one pixel.
2. **The test of the left menu goes back and forward in the history.** Playwright itself scrolls to a link before a click, so a click seldom tests the menu. A navigation in the history always does. The page menu gets its own test.
3. **The test and the page of #105 do not change.** The heading was in a part of the landing page that rose into its place. The test measured the heading while WebKit still gave an older position of this movement. #116 removed the movement, so the heading has only one position.
4. **The fixture ignores the warning that `localhost` is a bounce tracker, and only in Firefox.** The full text and the type of the message must match. Only the number of seconds can differ. A setting of Firefox could stop the warning, but the tests must use the browser as a reader does.

## Out of scope

- A mark that goes out of the menu when the area of the menu becomes smaller → #122
- The time limit of 30 seconds, which many tests reach on a busy computer → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #97: The cause is known, with evidence. | A temporary test records each scroll of the menu, on the commit of the issue. | On 04ed348, the mark was cut in 4 of 60 runs in Chromium and 2 of 60 in WebKit. In all six, the menu set its position to 493.47 pixels, and the browser kept 493. The mark was thus cut by 0.47 pixels. On `main` before this change, the old steps of the test passed 200 of 200 times. The new steps failed in both browsers, so the defect was still there. |
| #97: The test passes 200 of 200 times in WebKit, and also in Chromium. | `playwright test shell -g "only its mark moves" --repeat-each=200`. `playwright test menus -g "full mark of each section" --repeat-each=200` for the page menu. | Left menu: `200 passed` in WebKit and `200 passed` in Chromium, with 8 workers. Page menu: `400 passed` for both browsers. Without the change, both tests fail in both browsers. The two test files have `209 passed` in the three browsers. |
| #105: The cause is known, with evidence. | A temporary test records the opacity and the position of the heading, on the commit of the issue. | On 9c3569e, the heading was 5 and 21 pixels too low in 2 of 856 runs, directly after the opacity was 1. 44 more runs did not open the page in their time limit, so they measured nothing. It was correct in 856 of 856 runs after 900 ms more. The page thus scrolled to the correct position. |
| #105: The test passes 300 of 300 times in WebKit with 16 workers. | `playwright test landing -g "address of a heading" --project=webkit --repeat-each=300 --workers=16` | `300 passed`, on `main` before this change and also with it. |
| #112: This warning of Firefox does not make a test fail. | A temporary test makes Firefox write the real warning. `site.test.ts` contains the text of this warning. | Firefox wrote the real warning after a redirect through `localhost`. Without the filter, the test failed with only this warning. With it, `3 passed`. |
| #112: Each other warning and error still makes a test fail. | `site.test.ts`: "only the warning of Firefox about a bounce tracker is not an error of the page" | `60 passed` in the three browsers. The test has four other warnings and two errors. In Chromium and WebKit, the warning of Firefox counts too. |
