import { effect, onCleanup } from 'swarupa';

/** A browser can round a scroll position, and then hides up to one pixel of the element. */
const ROUNDING = 1;

/** Scrolls `area` only until the full `element` is visible. The page does not scroll. */
function showInArea(area: Element, element: Element) {
  // The area can have a border, which covers what is below it.
  const top = area.getBoundingClientRect().top + area.clientTop;
  const bottom = top + area.clientHeight;
  const inside = element.getBoundingClientRect();
  if (inside.top < top) area.scrollTop -= top - inside.top + ROUNDING;
  else if (inside.bottom > bottom) area.scrollTop += inside.bottom - bottom + ROUNDING;
}

/**
 * Shows the marked element after the mark changes, and each time `area` becomes visible. When
 * `area` becomes lower, an element that was fully visible stays visible. An element that the reader
 * scrolled away stays where it is.
 */
export function keepMarkInArea(area: Element, getMarked: () => Element | undefined) {
  effect(() => {
    const marked = getMarked();
    if (marked) showInArea(area, marked);
  });

  let height = area.clientHeight;
  const observer = new ResizeObserver(() => {
    const before = height;
    height = area.clientHeight;
    const marked = getMarked();
    if (!marked) return;
    // A hidden area has no height, and cannot scroll.
    if (before === 0) showInArea(area, marked);
    if (height >= before) return;
    const { top } = area.getBoundingClientRect();
    const inside = marked.getBoundingClientRect();
    const wasVisible = inside.top >= top - ROUNDING && inside.bottom <= top + before + ROUNDING;
    if (wasVisible) showInArea(area, marked);
  });
  observer.observe(area);
  onCleanup(() => observer.disconnect());
}
