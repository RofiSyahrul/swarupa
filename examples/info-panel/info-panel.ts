import { bindAttr, bindClass, define, on, signal } from 'swarupa';

define('info-panel', ({ host, get }) => {
  const button = get('button');
  const isOpen = signal(false);

  bindAttr(button, 'aria-expanded', () => String(isOpen.value));
  bindAttr(get('.text'), 'hidden', () => !isOpen.value);
  bindClass(host, 'is-open', () => isOpen.value);
  on(button, 'click', () => {
    isOpen.value = !isOpen.value;
  });
});
