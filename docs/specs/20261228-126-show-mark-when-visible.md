# A menu that becomes visible shows its mark

**Status:** implemented. **Issue:** #126
**Supersedes:** [#120, #122, #125](./20261228-120-122-125-menu-mark-and-checks.md) decisions 7 and 8

A hidden menu cannot scroll. A menu that became visible thus showed its start, and the mark of the open page or section could be below the visible area. Now the menu scrolls to its mark when it becomes visible.

## Decisions

1. **A menu becomes visible when its height changes from 0 to a larger value.** The `ResizeObserver` of #122 already follows the height of both menus. It thus finds an opened panel and a wider window, and the menus need no connection to the buttons.
2. **The menu shows its mark each time it becomes visible.** This is also true if the reader scrolled the list before it closed. A reader who opens the list again first needs to know the current place.
3. **The menu scrolls only until the full mark is visible.** A mark that is visible already does not move the menu. The page does not scroll.
4. **A menu that is visible before and after a change of its size keeps the behavior of #122.** Decisions 7 and 8 of [that spec](./20261228-120-122-125-menu-mark-and-checks.md) apply only to such a menu.
5. **The border of a menu does not count as its visible area.** The panel on a phone has a line at its lower edge. This line covered a part of the mark after the menu scrolled.
6. **The list of the sections opens at its start if no section has the mark.** The reader is then before the first section. Without this, the list keeps the position of its last mark.

## Out of scope

- A panel that is open while a wider window makes it a column → #133
- A menu that opens with an animation → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| On a low phone, the panel of the menu shows the mark of the open page when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | "the menu shows its mark each time it opens on a phone". Without the change, it fails in the three browsers. With it, it passes. |
| The panel "On this page" shows the mark of the section when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | "the list of the sections shows its mark each time it opens on a phone", with the same results. "the list of the sections opens at its start before the first section" proves decision 6, and fails in the three browsers without it. |
| After a window becomes wider, the menus that become visible show their marks. | Browser test in `menus.test.ts`, in the three browsers. For each menu, it makes a low window wider than the width that hides the menu. The mark must stay the same, because a new mark also scrolls the menu. | "the left menu shows its mark when a wider window makes it visible", and the same for the page menu. Without the change, both fail in the three browsers. With it, both pass. |

"a menu does not move when it opens and its mark is visible already" proves decision 3. The six new tests passed 180 of 180 times, 10 for each test in each browser.

The full run of `pnpm test:browser` had `2047 passed`, 3 skipped and 38 failed, on a computer with a load above 300. Of the 38, 36 reached the time limit of 30 seconds. All 38 passed in a second run with 3 workers. No failed test was in `menus.test.ts`.
