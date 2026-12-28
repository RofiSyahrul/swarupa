import { effect, on, onCleanup } from 'swarupa';

/** A browser can round a scroll position, and then hides up to one pixel of the element. */
const ROUNDING = 1;

/** The distance from `element` to the visible part of `area`. It is negative above, and 0 inside. */
function distanceFrom(area: Element, element: Element): number {
  const outside = area.getBoundingClientRect();
  const inside = element.getBoundingClientRect();
  // The line at the lower edge of a panel covers what is below it.
  const bottom = outside.bottom - Number.parseFloat(getComputedStyle(area).borderBottomWidth);
  if (inside.top < outside.top) return inside.top - outside.top;
  return Math.max(0, inside.bottom - bottom);
}

/** Scrolls `area` only until the full `element` is visible. The page does not scroll. */
function showInArea(area: Element, element: Element) {
  const distance = distanceFrom(area, element);
  if (distance !== 0) area.scrollTop += distance + Math.sign(distance) * ROUNDING;
}

/**
 * Shows the marked element after the mark changes, and each time `area` becomes visible. Without a
 * mark, `area` then shows its start. When the size of `area` changes, the element stays visible,
 * but only if the reader did not scroll it away. A link with the focus of the keyboard then comes
 * before the mark.
 */
export function keepMarkInArea(area: Element, getMarked: () => Element | undefined) {
  let isHidden = true;
  /** The reader did not scroll the mark away. */
  let isKept = false;
  let position = 0;

  function show(marked: Element) {
    showInArea(area, marked);
    isKept = true;
    position = area.scrollTop;
  }
  function look(marked: Element | undefined) {
    isKept = !!marked && Math.abs(distanceFrom(area, marked)) <= ROUNDING;
    position = area.scrollTop;
  }

  effect(() => {
    const marked = getMarked();
    if (marked) show(marked);
    else isKept = false;
  });

  on(area, 'scroll', () => {
    // Not each event comes from the reader. One comes after `showInArea()`, and one after the list
    // becomes too short for its position. The size can change before them, and the mark then has a
    // new place.
    const expected = Math.min(position, area.scrollHeight - area.clientHeight);
    if (Math.abs(area.scrollTop - expected) > ROUNDING) look(getMarked());
  });

  const observer = new ResizeObserver(() => {
    const wasHidden = isHidden;
    // A hidden area has no height, and cannot scroll. It keeps its old position.
    isHidden = area.clientHeight === 0;
    if (isHidden) return;
    const marked = getMarked();
    if (marked && (wasHidden || isKept)) show(marked);
    else {
      if (wasHidden) area.scrollTop = 0;
      look(marked);
    }
    // A click also gives the focus, but the reader then does not need to see it.
    const focused = area.querySelector(':focus-visible');
    if (!focused) return;
    showInArea(area, focused);
    position = area.scrollTop;
  });
  observer.observe(area);
  onCleanup(() => observer.disconnect());
}
