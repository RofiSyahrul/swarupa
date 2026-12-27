# The browser tests of the site click links that do not move

**Status:** planned. **Issue:** #80

A click on a link of the landing page sometimes did not open its page in the browser tests. The link moved between the press and the release of the mouse button. The browser tests of the site now ask for less motion.

The user skipped both gates. The user did not approve these decisions one by one.

## Decisions

1. **The browser tests of the site ask for less motion.** A link then stays in its place during a click, in each test and in each browser.
2. **A test of a motion asks for the motion itself.** It calls `page.emulateMedia({ reducedMotion: 'no-preference' })`, so a reader of the test sees what it needs.
3. **The tests get no retry, no forced click and no longer time.** A retry hides an unstable test, and a forced click skips the checks of Playwright.
4. **The landing page does not change here.** A reader can lose a click in the same way, but a change of the motion is a decision about the design.

## Design

The failure has these steps:

1. Playwright checks that the link does not move. The link is below the first screen, so this is true.
2. Playwright scrolls to the link. Its part (`data-reveal`) comes into view, and rises 28 px in 640 ms.
3. Playwright presses the mouse button on the link. The part continues to rise.
4. Playwright releases the button. The link is now above the mouse, and another element is there.
5. The browser sends the `click` event to the element that contains both. The link gets no `click`, and there is no navigation.

On a busy computer, more time goes by between steps 3 and 4. The failure is then more frequent. The forward button has no part in it: the first click of the test fails.

This is the log of one failure in Firefox. The mouse is at 511,697:

| Time | Event | Target | The link, from top to bottom |
|---|---|---|---|
| 4128 ms | `pointerdown` | `A` | 673.1 to 698.7 |
| 4148 ms | `pointerup` | `DD` | 671.3 to 696.9 |
| 4149 ms | `click` | `DIV` | 671.3 to 696.9 |

With less motion, the view transitions still run, but without animations. The tests of the names in a transition thus stay correct.

## Out of scope

- A reader can lose a click on a link that rises → #109

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A text says why the test can fail. | "Design" in this spec, and the comment in `apps/docs/e2e/site.ts` | |
| The test passes 50 of 50 times in Firefox, also while other programs use the processor. | The test runs 50 times in Firefox with 8 workers on a busy computer. The same run without the change fails. | |
