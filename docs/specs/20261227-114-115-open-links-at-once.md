# A click during the transition opens its link, and each link has a space before it

**Status:** planned. **Issues:** #114, #115

The pictures of a transition between two pages are above the page for about 320 ms, and get each click. A link that the reader clicked at this time did not open. Also, the build removed the line break before four links, so a word touched the link. Now the link opens, and the four sentences have their space.

## Decisions

1. **A click during the transition ends it at once and opens the link at its position.** The browser sends this click to `<html>`. The script calls `skipTransition()`, and then finds the link with `elementFromPoint()`. Without a click, the transition stays as it was.
2. **The script acts on the click, not on the press.** A touch that scrolls the page thus does not end the transition. If the transition ends between the press and the release, the script still opens the link.
3. **The press and the release must be on the same link.** A press that moves off the link opens nothing, but it ends the transition. The script cannot find the link before the transition ends.
4. **A click with Ctrl, Cmd or Shift, or with the middle button, opens the link in a new tab.** The script calls `window.open()`, because WebKit ignores the keys of a click that a script makes. The browser decides if the new tab gets the focus.
5. **The second click of a double-click opens nothing.** The first click opens a page, and the second one can come during its transition. It would open a link that the reader did not see.
6. **A click on something that is not a link only ends the transition.** #114 is about links.
7. **The script is a component of its own in the page shell.** The pages of the examples have transitions too, but no header. The component stays on the page during a navigation, as the header does.
8. **The four links get `{' '}` before them.** The alternative is `compressHTML: true` in Astro, which keeps such spaces, but it changes the HTML of all pages. The fourth link is on the page with the answer to the booking.
9. **A browser test looks for a word that touches a link, `<code>`, `<strong>` or `<em>`.** It reads each page of the build and both answers to the booking. It looks before and after the element.

The other browser tests of the site still ask for less motion ([#109](./20261227-109-press-links-that-appear.md), decision 5). The weak contrast of a text that fades in is now the only reason.

## Out of scope

- A click on a button or a field during the transition → #117
- The new tab in the background, as with a usual click of the middle button → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #114: A click on a visible link directly after a navigation opens its page, in Chromium, Firefox and WebKit. | `transitions.test.ts`: the tests stop the transition at its start, and then click. They cover a click, a new tab, a page without the header, a press that moves off, a double-click and a click next to a link. | |
| #114: The title and the content still have their transition. | `shell.test.ts`: "the title moves, and nothing moves for a reader who prefers less motion". `transitions.test.ts`: without a click, the transition continues. | |
| #114: The transition still has no motion for a reader who prefers less motion. | The same test of `shell.test.ts` | |
| #115: The three sentences have a space before their link. | `pages.test.ts`: "no word touches a link or a code" | |
| #115: A check finds a word that touches a link in the built pages. | The same test. It fails with the old files. | |
