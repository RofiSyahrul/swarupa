import {
  bindText,
  define,
  on,
  readFromParent,
  type Signal,
  shareWithChildren,
  signal,
  type Token,
} from 'swarupa';

const countToken: Token<Signal<number>> = Symbol('count');

define('count-box', ({ host, get }) => {
  const output = get('output');
  const count = signal(Number(output.textContent));

  bindText(output, () => count.value);
  shareWithChildren(host, countToken, () => count);
});

define('count-button', ({ host, get }) => {
  const shared = readFromParent(host, countToken);

  on(get('button'), 'click', () => {
    const count = shared.value;
    if (count) count.value++;
  });
});
