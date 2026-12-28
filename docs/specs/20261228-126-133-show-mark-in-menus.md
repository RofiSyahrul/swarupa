# The menus show their mark when they open and when a phone turns

**Status:** implemented. **Issues:** #126, #133
**Supersedes:** [#120, #122, #125](./20261228-120-122-125-menu-mark-and-checks.md) decisions 7 and 8

A hidden menu cannot scroll. In #126, a menu that became visible thus showed its start, and not the mark of the open page or section. In #133, an open menu lost its mark when a phone turned, because the panel became a column. Now the menu scrolls to its mark in both cases.

## Decisions

1. **A menu with the height 0 is hidden.** The `ResizeObserver` of #122 already follows both menus. It thus finds an opened panel and a wider window, and the menus need no connection to the buttons.
2. **The menu shows its mark each time it becomes visible.** This is also true if the reader scrolled the list before it closed. A reader who opens the list again first needs to know the current place.
3. **The menu scrolls only until the full mark is visible.** A mark that is visible already does not move the menu. The page does not scroll.
4. **After each change of its size, a visible menu shows its mark, unless the reader scrolled the mark away.** This replaces decision 7 of #122, which covered only a lower menu. A mark that the reader scrolled away stays away, as in decision 8 of #122. If a new size makes the full mark visible again, the menu keeps it from then on.
5. **The border of a menu does not count as its visible area.** The panel on a phone has a line at its lower edge. This line covered a part of the mark after the menu scrolled.
6. **The list of the sections opens at its start if no section has the mark.** The reader is then before the first section. Without this, the list keeps the position of its last mark.
7. **The menu remembers if the reader scrolled the mark away.** After a change of the layout, the mark has a new place, so the menu cannot calculate the old one.
8. **A scroll event counts only if the reader scrolled.** The browser also sends an event after the menu scrolls itself, and after a list becomes too short for its position. The size can change before such an event. The first version did not know this, and lost the mark when a phone turned back.

## Out of scope

- A visible link that gets the focus, and that the menu then hides → #136
- A menu that opens with an animation → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| #126: On a low phone, the panel of the menu shows the mark of the open page when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | "the menu shows its mark each time it opens on a phone". Without the change, it fails in the three browsers. With it, it passes. |
| #126: The panel "On this page" shows the mark of the section when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | "the list of the sections shows its mark each time it opens on a phone", with the same results. "the list of the sections opens at its start before the first section" proves decision 6, and fails in the three browsers without it. |
| #126: After a window becomes wider, the menus that become visible show their marks. | Browser test in `menus.test.ts`, in the three browsers. For each menu, it makes a low window wider than the width that hides the menu. The mark must stay the same, because a new mark also scrolls the menu. | "the left menu shows its mark when a wider window makes it visible", and the same for the page menu. Without the change, both fail in the three browsers. With it, both pass. |
| #133: After an open panel becomes a column, the menu shows the full mark, if the mark was visible before. | Browser tests in `menus.test.ts`, in the three browsers. They open the panel, and change the window from 430 × 932 to 932 × 430 pixels, and from 600 × 500 to 1000 × 300 pixels. One test also turns the phone back. | "an open menu keeps its mark from 430 to 932 px", and the same from 600 to 1000 px. Without the change, both fail in the three browsers. "an open menu keeps its mark when the phone turns back" fails in Chromium and WebKit with the first version of decision 8. With the change, all pass. |
| #133: A menu that the reader scrolled away from its mark does not jump back. | Browser test in `menus.test.ts`, in the three browsers. It opens the panel, scrolls it to its start, and makes the window wider. | "an open menu that the reader scrolled does not jump back to its mark". It passes. It fails if the menu always shows its mark. |

"a menu does not move when it opens and its mark is visible already" proves decision 3. "a link that gets the focus stays visible, also if the mark was visible" proves that a scroll of the focus counts as a scroll of the reader. The tests of both menus passed 420 of 420 times, 10 for each of 14 tests in each browser.

A full run of `pnpm test:browser` covered only #126. It had `2047 passed`, 3 skipped and 38 failed, on a computer with a load above 300. All 38 passed in a second run with 3 workers. For both issues together, the CI of the pull request runs all browser tests.
