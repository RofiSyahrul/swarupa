import { bindAttr, define, effect, on, signal } from 'swarupa';
import { showInArea } from '#lib/scroll.shared.ts';

/* The menu stays on the page while the reader is in one section. */
define('section-menu', ({ host, queryAll }) => {
  const links = queryAll('a');
  const path = signal(location.pathname);
  let scrollTop = 0;

  for (const link of links) {
    bindAttr(link, 'aria-current', () => (link.pathname === path.value ? 'page' : null));
  }
  effect(() => {
    const current = links.find(({ pathname }) => pathname === path.value);
    if (current) showInArea(host, current);
  });

  // Not each browser keeps the scroll position of an element that moves to the new page.
  on(document, 'astro:before-swap', () => {
    scrollTop = host.scrollTop;
  });
  on(
    document,
    'astro:after-swap',
    () => {
      host.scrollTop = scrollTop;
      path.value = location.pathname;
    },
    // It runs before the listener of the title, which looks for a visible link.
    { capture: true },
  );
});
