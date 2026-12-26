import { bindAttr, bindText, define, flush, on, signal } from 'swarupa';

define('grow-panel', ({ get }) => {
  const button = get('button');
  const panel = get('.panel');
  const isOpen = signal(false);
  const height = signal(0);

  bindAttr(button, 'aria-expanded', () => String(isOpen.value));
  bindAttr(panel, 'hidden', () => !isOpen.value);
  bindText(get('output'), () => height.value);

  on(button, 'click', () => {
    isOpen.value = !isOpen.value;
    // Without flush(), the panel changes later, and this code gets its old height.
    flush();
    height.value = panel.offsetHeight;
  });
});
