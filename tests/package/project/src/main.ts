import { attr, define, flush, on, signal, text } from 'swarupa';

define('info-panel', ({ get }) => {
  const open = signal(false);
  const height = signal(0);
  const button = get('button');
  const panel = get('.panel');

  attr(button, 'aria-expanded', () => String(open.value));
  attr(panel, 'hidden', () => !open.value);
  text(get('output'), () => `${height.value} px`);
  on(button, 'click', () => {
    open.value = !open.value;
    flush();
    height.value = panel.offsetHeight;
  });
});
