/** A browser can round a scroll position, and then hides up to one pixel of the element. */
const ROUNDING = 1;

/** Scrolls `area` only until the full `element` is visible. The page does not scroll. */
export function showInArea(area: Element, element: Element) {
  const outside = area.getBoundingClientRect();
  const inside = element.getBoundingClientRect();
  if (inside.top < outside.top) area.scrollTop -= outside.top - inside.top + ROUNDING;
  else if (inside.bottom > outside.bottom) {
    area.scrollTop += inside.bottom - outside.bottom + ROUNDING;
  }
}
