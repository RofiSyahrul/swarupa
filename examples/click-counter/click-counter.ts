import { bindText, define, on, signal } from 'swarupa';

define('click-counter', ({ get }) => {
  const output = get('output');
  const count = signal(Number(output.textContent));

  bindText(output, () => count.value);
  on(get('button'), 'click', () => {
    count.value++;
  });
});
