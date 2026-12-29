import { bindAttr, bindClass, bindText, define, effect, readOnEvent, readVisible } from 'swarupa';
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

  function findCurrent() {
    const end = document.documentElement.scrollHeight - innerHeight;
    return currentSection({
      tops: headings.map((heading) => heading.getBoundingClientRect().top),
      // A link to a heading scrolls it to this position.
      line: Number.parseFloat(style.scrollMarginTop),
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
  const titleStyle = getComputedStyle(title);
  // The header and the bar cover the title before it leaves the window. Their height depends on the width.
  const covered = readOnEvent(window, 'resize', () => titleStyle.scrollMarginTop);
  const toTop = get('.to-top');
  effect(() => {
    const isTitleInView = readVisible(title, { margin: `-${covered.value} 0px 0px` });
    bindClass(toTop, 'is-below-title', () => !isTitleInView.value);
  });
});
