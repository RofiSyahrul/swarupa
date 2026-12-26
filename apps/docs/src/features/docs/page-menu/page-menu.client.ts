import { bindAttr, bindText, define, delegate, effect, on, signal } from 'swarupa';
import { showInArea } from '#lib/scroll.shared.ts';
import { currentSection } from './page-menu.shared.ts';

/** Browsers round the scroll position to parts of a pixel. */
const TOLERANCE = 2;

define('page-menu', ({ get, queryAll }) => {
  const links = queryAll('li a');
  if (links.length === 0) return;
  const list = get('nav');
  const current = signal(-1);

  function follow() {
    const headings = links
      .map(({ hash }) => document.getElementById(decodeURIComponent(hash.slice(1))))
      .filter((heading) => heading !== null);
    if (!headings[0]) return;
    const end = document.documentElement.scrollHeight - innerHeight;
    current.value = currentSection({
      tops: headings.map((heading) => heading.getBoundingClientRect().top),
      // A link to a heading scrolls it to this position.
      line: Number.parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + TOLERANCE,
      isAtEnd: scrollY > 0 && scrollY >= end - TOLERANCE,
      selected: links.findIndex(({ hash }) => hash === location.hash),
    });
  }

  for (const [index, link] of links.entries()) {
    bindAttr(link, 'aria-current', () => (current.value === index ? 'true' : null));
  }
  bindText(get('.current'), () => links[current.value]?.textContent ?? '');
  effect(() => {
    const link = links[current.value];
    if (link) showInArea(list, link);
  });
  follow();
  on(document, 'scroll', follow);
  on(window, 'resize', follow);
  // At the end of the page, a link to a section can change the address without a scroll.
  delegate(document, 'click', 'a[href^="#"]', () => {
    setTimeout(follow);
  });
});
