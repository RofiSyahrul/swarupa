import { effect, onCleanup } from 'swarupa';

/** A browser can round a scroll position, and then hides up to one pixel of the element. */
const ROUNDING = 1;

/** Scrolls `area` only until the full `element` is visible. The page does not scroll. */
function showInArea(area: Element, element: Element) {
  const outside = area.getBoundingClientRect();
  const inside = element.getBoundingClientRect();
  if (inside.top < outside.top) area.scrollTop -= outside.top - inside.top + ROUNDING;
  else if (inside.bottom > outside.bottom) {
    area.scrollTop += inside.bottom - outside.bottom + ROUNDING;
  }
}

/**
 * Shows the marked element after the mark changes. When `area` becomes lower, an element that was
 * fully visible stays visible. An element that the reader scrolled away stays where it is.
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
    if (height >= before || !marked) return;
    const { top } = area.getBoundingClientRect();
    const inside = marked.getBoundingClientRect();
    const wasVisible = inside.top >= top - ROUNDING && inside.bottom <= top + before + ROUNDING;
    if (wasVisible) showInArea(area, marked);
  });
  observer.observe(area);
  onCleanup(() => observer.disconnect());
}
