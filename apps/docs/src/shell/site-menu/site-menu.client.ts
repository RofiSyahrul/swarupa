import { bindAttr, define, on, signal } from 'swarupa';
import { currentOf } from './site-menu.shared.ts';

define('site-menu', ({ queryAll }) => {
  const path = signal(location.pathname);
  for (const link of queryAll('a.section')) {
    bindAttr(link, 'aria-current', () => currentOf(link.pathname, path.value) ?? null);
  }
  // The header stays on the page during a navigation.
  on(document, 'astro:after-swap', () => {
    path.value = location.pathname;
  });
});
