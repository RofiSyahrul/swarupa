# A menu that becomes visible shows its mark

**Status:** planned. **Issue:** #126

A hidden menu cannot scroll. A menu that became visible thus showed its start, and the mark of the open page or section could be below the visible area. Now the menu scrolls to its mark when it becomes visible.

## Decisions

1. **A menu becomes visible when its height changes from 0 to a larger value.** The `ResizeObserver` of #122 already follows the height of both menus. It thus finds an opened panel and a wider window, and the menus need no connection to the buttons.
2. **The menu shows its mark each time it becomes visible.** This is also true if the reader scrolled the list before it closed. A reader who opens the list again first needs to know the current place.
3. **The menu scrolls only until the full mark is visible.** A mark that is visible already does not move the menu. The page does not scroll.
4. **A menu that is visible before and after a change of its size keeps the behavior of #122.** Decisions 7 and 8 of [that spec](./20261228-120-122-125-menu-mark-and-checks.md) apply only to such a menu.
5. **The border of a menu does not count as its visible area.** The panel on a phone has a line at its lower edge. This line covered a part of the mark after the menu scrolled.

## Out of scope

- A menu that opens with an animation → not planned

## Checks

| Acceptance criterion | Check | Evidence |
|---|---|---|
| On a low phone, the panel of the menu shows the mark of the open page when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | |
| The panel "On this page" shows the mark of the section when it opens. | Browser test in `menus.test.ts`, in the three browsers, on a low phone. It opens the panel, scrolls it, and opens it again. | |
| After a window becomes wider, the menus that become visible show their marks. | Browser test in `menus.test.ts`, in the three browsers. For each menu, it makes a low window wider than the width that hides the menu. The mark must stay the same, because a new mark also scrolls the menu. | |
