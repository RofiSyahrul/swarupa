import { bindAttr, define, readOnEvent } from 'swarupa';
import { currentOf } from './site-menu.shared.ts';

define('site-menu', ({ queryAll }) => {
  // The header stays on the page during a navigation.
  const path = readOnEvent(document, 'astro:after-swap', () => location.pathname);
  for (const link of queryAll('a.section')) {
    bindAttr(link, 'aria-current', () => currentOf(link.pathname, path.value) ?? null);
  }
});
