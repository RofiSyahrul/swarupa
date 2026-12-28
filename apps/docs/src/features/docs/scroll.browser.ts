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
 * mark, `area` then shows its start. When the size of `area` changes, an element that was fully
 * visible stays visible. An element that the reader scrolled away stays where it is.
 */
export function keepMarkInArea(area: Element, getMarked: () => Element | undefined) {
  /** The next change of the size shows the mark. After the change, its old place is not known. */
  let isKept = true;
  let position = 0;
  const remember = () => {
    position = area.scrollTop;
    const marked = getMarked();
    const isHidden = area.clientHeight === 0;
    isKept = isHidden || (!!marked && Math.abs(distanceFrom(area, marked)) <= ROUNDING);
  };

  effect(() => {
    const marked = getMarked();
    if (marked) showInArea(area, marked);
    remember();
  });
  on(area, 'scroll', () => {
    // The event of `showInArea()` can come after the size changed, and the mark then has a new place.
    if (area.scrollTop !== position) remember();
  });

  const observer = new ResizeObserver(() => {
    const marked = getMarked();
    if (isKept && marked) showInArea(area, marked);
    // Only an area that was hidden is kept without a mark. It has its old position.
    else if (isKept) area.scrollTop = 0;
    remember();
  });
  observer.observe(area);
  onCleanup(() => observer.disconnect());
}
