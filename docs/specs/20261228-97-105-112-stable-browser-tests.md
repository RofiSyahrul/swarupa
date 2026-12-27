# The browser tests of the site give the same result in each run

**Status:** planned. **Issues:** #97, #105, #112

Three browser tests of the site could fail without a change of the code. Each had a different cause. In #97, the page was wrong. In #105 and #112, only the test was wrong.

## Decisions

1. **The two menus scroll one pixel further than the edge of the mark.** Chromium and WebKit round a scroll position to a full pixel. This can hide a part of the mark. Rounding never takes more than one pixel.
2. **The test of the left menu goes back and forward in the history.** Playwright itself scrolls to a link before a click, so a click seldom tests the menu. A navigation in the history always does. The page menu gets its own test.
3. **The test and the page of #105 do not change.** The heading was in a part of the landing page that rose into its place. The test measured the heading while WebKit still gave an older position of this movement. #116 removed the movement, so the heading has only one position.
4. **The fixture ignores the warning that `localhost` is a bounce tracker, and only in Firefox.** The full text and the type of the message must match. Only the number of seconds can differ. A setting of Firefox could stop the warning, but the tests must use the browser as a reader does.

## Out of scope

- The time limit of 30 seconds, which many tests reach on a busy computer → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #97: The cause is known, with evidence. | A temporary test records each scroll of the menu, on the commit of the issue. | |
| #97: The test passes 200 of 200 times in WebKit, and also in Chromium. | `playwright test shell -g "only its mark moves" --repeat-each=200`. `playwright test menus -g "full mark of each section" --repeat-each=200` for the page menu. | |
| #105: The cause is known, with evidence. | A temporary test records the opacity and the position of the heading, on the commit of the issue. | |
| #105: The test passes 300 of 300 times in WebKit with 16 workers. | `playwright test landing -g "address of a heading" --project=webkit --repeat-each=300 --workers=16` | |
| #112: This warning of Firefox does not make a test fail. | A temporary test makes Firefox write the real warning. `site.test.ts` contains the text of this warning. | |
| #112: Each other warning and error still makes a test fail. | `site.test.ts`: "only the warning of Firefox about a bounce tracker is not an error of the page" | |
