/** Scrolls `area` only as far as necessary to show `element`. The page does not scroll. */
export function showInArea(area: Element, element: Element) {
  const outside = area.getBoundingClientRect();
  const inside = element.getBoundingClientRect();
  if (inside.top < outside.top) area.scrollTop -= outside.top - inside.top;
  else if (inside.bottom > outside.bottom) area.scrollTop += inside.bottom - outside.bottom;
}
