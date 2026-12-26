import { bindAttr, define, on, signal } from 'swarupa';
import { currentOf } from './site-menu.shared.ts';

define('site-menu', ({ get, queryAll }) => {
  const button = get('button');
  const isOpen = signal(false);
  const path = signal(location.pathname);

  bindAttr(button, 'aria-expanded', () => String(isOpen.value));
  for (const link of queryAll('a.section')) {
    bindAttr(link, 'aria-current', () => currentOf(link.pathname, path.value) ?? null);
  }

  on(button, 'click', () => {
    isOpen.value = !isOpen.value;
  });
  on(document, 'keydown', ({ key }) => {
    if (key !== 'Escape' || !isOpen.value) return;
    isOpen.value = false;
    button.focus();
  });
  // The header stays on the page during a navigation.
  on(document, 'astro:after-swap', () => {
    isOpen.value = false;
    path.value = location.pathname;
  });
});
