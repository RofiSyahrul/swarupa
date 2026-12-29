import { bindAttr, define, on, readOnEvent } from 'swarupa';
import { keepMarkInArea } from '../scroll.browser.ts';

/* The menu stays on the page while the reader is in one section. */
define('section-menu', ({ host, queryAll }) => {
  const links = queryAll('a');
  const path = readOnEvent(document, 'astro:after-swap', () => location.pathname);
  let scrollTop = 0;

  for (const link of links) {
    bindAttr(link, 'aria-current', () => (link.pathname === path.value ? 'page' : null));
  }
  keepMarkInArea(host, () => links.find(({ pathname }) => pathname === path.value));

  // Not each browser keeps the scroll position of an element that moves to the new page.
  on(document, 'astro:before-swap', () => {
    scrollTop = host.scrollTop;
  });
  on(
    document,
    'astro:after-swap',
    () => {
      host.scrollTop = scrollTop;
    },
    // It runs before the listener of the title, which looks for a visible link.
    { capture: true },
  );
});
