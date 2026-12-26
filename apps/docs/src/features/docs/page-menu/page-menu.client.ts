import { bindAttr, bindText, define, delegate, effect, on, signal } from 'swarupa';
import { showInArea } from '../scroll.browser.ts';
import { currentSection, TOLERANCE } from './page-menu.shared.ts';

define('page-menu', ({ get, queryAll }) => {
  const links = queryAll('li a');
  if (links.length === 0) return;
  const list = get('nav');
  const current = signal(-1);

  const headings = links
    .map(({ hash }) => document.getElementById(decodeURIComponent(hash.slice(1))))
    .filter((heading) => heading !== null);
  const [first] = headings;
  if (!first) return;
  // This object is live, so it also has the value after a change of the width.
  const style = getComputedStyle(first);

  function follow() {
    const end = document.documentElement.scrollHeight - innerHeight;
    current.value = currentSection({
      tops: headings.map((heading) => heading.getBoundingClientRect().top),
      // A link to a heading scrolls it to this position.
      line: Number.parseFloat(style.scrollMarginTop),
      isAtEnd: scrollY >= end - TOLERANCE,
      isScrolled: scrollY > 0,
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
