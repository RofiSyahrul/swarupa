# The menus show their mark when they open and when a phone turns

**Status:** implemented. **Issues:** #126, #133
**Supersedes:** [#120, #122, #125](./20261228-120-122-125-menu-mark-and-checks.md) decisions 7 and 8

A hidden menu cannot scroll. In #126, a menu that became visible thus showed its start, and not the mark of the open page or section. In #133, an open menu lost its mark when a phone turned, because the panel became a column. Now the menu scrolls to its mark in both cases.

## Decisions

1. **A menu with the height 0 is hidden.** The `ResizeObserver` of #122 already follows both menus. It thus finds an opened panel and a wider window, and the menus need no connection to the buttons.
2. **The menu shows its mark each time it becomes visible.** This is also true if the reader scrolled the list before it closed. A reader who opens the list again first needs to know the current place.
3. **The menu scrolls only until the full mark is visible.** A mark that is visible already does not move the menu. The page does not scroll.
4. **After each change of its size, a visible menu shows its mark if the full mark was visible before.** This replaces decision 7 of #122, which covered only a lower menu. If the reader scrolled the mark away, it stays away, as in decision 8 of #122.
5. **The border of a menu does not count as its visible area.** The panel on a phone has a line at its lower edge. This line covered a part of the mark after the menu scrolled.
6. **The list of the sections opens at its start if no section has the mark.** The reader is then before the first section. Without this, the list keeps the position of its last mark.
7. **The menu remembers if its mark was visible.** After a change of the layout, the mark has a new place, so the menu cannot calculate the old one. The menu remembers this after a change of the mark, of the size, and of the scroll position.
8. **A scroll event without a new position changes nothing.** The browser sends the event of the menu's own scroll later. The size can change before it, and the event then finds the mark in its new place.

## Out of scope

- A menu that opens with an animation → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| On a low phone, the panel of the menu shows the mark of the open page when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | "the menu shows its mark each time it opens on a phone". Without the change, it fails in the three browsers. With it, it passes. |
| The panel "On this page" shows the mark of the section when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | "the list of the sections shows its mark each time it opens on a phone", with the same results. "the list of the sections opens at its start before the first section" proves decision 6, and fails in the three browsers without it. |
| After a window becomes wider, the menus that become visible show their marks. | Browser test in `menus.test.ts`, in the three browsers. For each menu, it makes a low window wider than the width that hides the menu. The mark must stay the same, because a new mark also scrolls the menu. | "the left menu shows its mark when a wider window makes it visible", and the same for the page menu. Without the change, both fail in the three browsers. With it, both pass. |

"a menu does not move when it opens and its mark is visible already" proves decision 3. The six new tests passed 180 of 180 times, 10 for each test in each browser.

The full run of `pnpm test:browser` had `2047 passed`, 3 skipped and 38 failed, on a computer with a load above 300. Of the 38, 36 reached the time limit of 30 seconds. All 38 passed in a second run with 3 workers. No failed test was in `menus.test.ts`.
