import { bindAttr, bindText, define, flush, on, signal } from 'swarupa';

define('info-panel', ({ get }) => {
  const open = signal(false);
  const height = signal(0);
  const button = get('button');
  const panel = get('.panel');

  bindAttr(button, 'aria-expanded', () => String(open.value));
  bindAttr(panel, 'hidden', () => !open.value);
  bindText(get('output'), () => `${height.value} px`);
  on(button, 'click', () => {
    open.value = !open.value;
    flush();
    height.value = panel.offsetHeight;
  });
});
