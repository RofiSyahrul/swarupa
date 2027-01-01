import { bindAttr, bindClass, bindText, define, readOnEvent } from 'swarupa';
import { keepMarkInArea } from '../scroll.browser.ts';
import { currentSection, TOLERANCE } from './page-menu.shared.ts';

define('page-menu', ({ get, queryAll }) => {
  const links = queryAll('li a');
  if (links.length === 0) return;
  const list = get('nav');

  const headings = links
    .map(({ hash }) => document.getElementById(decodeURIComponent(hash.slice(1))))
    .filter((heading) => heading !== null);
  const [first] = headings;
  if (!first) return;
  // This object is live, so it also has the value after a change of the width.
  const style = getComputedStyle(first);
  /** A link to a heading scrolls it to this position. The header and the bar cover what is above it. */
  const readLine = () => Number.parseFloat(style.scrollMarginTop);

  function findCurrent() {
    const end = document.documentElement.scrollHeight - innerHeight;
    return currentSection({
      tops: headings.map((heading) => heading.getBoundingClientRect().top),
      line: readLine(),
      isAtEnd: scrollY >= end - TOLERANCE,
      isScrolled: scrollY > 0,
      selected: links.findIndex(({ hash }) => hash === location.hash),
    });
  }
  // At the end of the page, a link to a section can change the address without a scroll. The router
  // then sends `popstate`.
  const current = readOnEvent(window, ['scroll', 'resize', 'popstate'], findCurrent);

  for (const [index, link] of links.entries()) {
    bindAttr(link, 'aria-current', () => (current.value === index ? 'true' : null));
  }
  bindText(get('.current'), () => links[current.value]?.textContent ?? '');
  keepMarkInArea(list, () => links[current.value]);

  const title = document.querySelector('h1');
  if (!title) return;
  const isBelowTitle = readOnEvent(
    window,
    ['scroll', 'resize'],
    () => title.getBoundingClientRect().bottom < readLine(),
  );
  bindClass(get('.to-top'), 'is-below-title', () => isBelowTitle.value);
});
