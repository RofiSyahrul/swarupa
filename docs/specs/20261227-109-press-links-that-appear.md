# A click on a visible link of the landing page always opens its page

**Status:** planned. **Issue:** #109
**Supersedes:** [#16](./20261225-16-docs-site-shell.md) decision 22

The links of the landing page moved while a part came into view, while the page loaded, and while the reader pressed a button. The browser then sent the `click` event to another element, and no page opened. Now no link moves.

The user approved all decisions. The user skipped the approval of this spec.

## Decisions

1. **Each part below the first screen appears one time with `opacity` only.** It keeps its place, so a press and a release at one position reach the same link. The alternative was to pause the motion during a press, but the link still moves while the reader aims. The duration stays 640 ms, and the time between two parts stays 60 ms.
2. **Nothing on the first screen moves.** Its two buttons rose too, and lost clicks while the page loaded. A fade does not fit, because this text is visible from the start.
3. **A button does not move when the reader presses it.** It moved down 1 px, and a press on its top edge lost the click. This applies to each page with this button. The color for the mouse stays.
4. **The tests set the time of the animations themselves.** They press at 50 ms and release at 300 ms of the animation. A slow computer thus gives the same result.
5. **The other browser tests of the site continue to ask for less motion.** The reason is now only the contrast: a text that fades in has a weak contrast for a moment.

## Design

A press of 100 ms on the built site before the change, at one position. The results are the number of clicks that opened the link:

| Link | Chromium | Firefox | WebKit |
|---|---|---|---|
| "limits", lower edge, in the first 150 ms | 0 of 12 | 0 of 12 | 0 of 12 |
| "limits", lower edge, after 300 ms | 4 of 4 | 4 of 4 | 4 of 4 |
| "Compare libraries", lower edge, while the page loads | 0 of 5 | 0 of 5 | 0 of 5 |
| "Compare libraries", top edge, no animation | 5 of 5 | 0 of 5 | 0 of 5 |

## Out of scope

- A pause of the motion during a press → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| A press and a release at one position of a link open its page, also while its part comes into view. | `landing.test.ts`: "a link opens its page while its part appears" | |
| The same, on the first screen | `landing.test.ts`: "a button of the first screen opens its page while the page loads" | |
| The same, for a button | `landing.test.ts`: "a press on the top edge of a button opens its page" | |
| The motion still stops for a reader who prefers less motion. | `landing.test.ts`: "it is visible at once for less motion, and on paper". The page has no animation. | |
