import { bindClass, define, on, onCleanup, signal } from 'swarupa';

/*
 * CSS keeps the first column. It cannot also keep the header row, because the area that scrolls to the
 * side catches `position: sticky`. A copy of this row is thus outside the area, and follows it. It is
 * not `inert`, because a click on it would then go to the row behind it.
 */
define('sticky-table', ({ host, get }) => {
  const area = get('.area');
  const head = get('.head');
  const row = area.querySelector('thead');
  if (!row) return;

  const table = document.createElement('table');
  table.append(row.cloneNode(true));
  head.replaceChildren(table);
  const copies = [...table.querySelectorAll('th')];
  const columns = [...row.querySelectorAll('th')];

  const isScrolled = signal(area.scrollLeft > 0);
  /** A wider first column leaves the others too little space, so it moves with them. */
  const keepsColumn = signal(false);
  const follow = () => {
    head.scrollLeft = area.scrollLeft;
    isScrolled.value = area.scrollLeft > 0;
  };
  const measure = () => {
    const widths = columns.map((column) => column.getBoundingClientRect().width);
    const [first = 0] = widths;
    keepsColumn.value = first <= area.clientWidth / 2;
    for (const [index, width] of widths.entries()) {
      copies[index]?.style.setProperty('width', `${width}px`);
    }
    follow();
  };

  bindClass(host, 'is-scrolled', () => isScrolled.value);
  bindClass(host, 'keeps-column', () => keepsColumn.value);
  on(area, 'scroll', follow);
  // A browser does not scroll to a link that is only partly behind the first column.
  on(area, 'focusin', ({ target }) => {
    const [first] = columns;
    const link = target as Element;
    if (!first || !keepsColumn.value || !link.matches('td:not(:first-child) :focus-visible'))
      return;
    const hidden = first.getBoundingClientRect().right - link.getBoundingClientRect().left;
    if (hidden > 0) area.scrollLeft -= hidden;
  });
  // It also calls `measure` at the start, and after the fonts change a column.
  const observer = new ResizeObserver(measure);
  for (const element of [area, ...columns]) observer.observe(element);
  onCleanup(() => {
    observer.disconnect();
    head.replaceChildren();
  });
});
