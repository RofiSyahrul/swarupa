import { bindText, define, effect, on, onCleanup, signal } from 'swarupa';

define('count-down', ({ host, get }) => {
  const text = get('.left');
  const button = get('button');
  const start = Number(host.dataset.seconds);
  const left = signal(Number(text.textContent));
  const isRunning = signal(false);

  effect(() => {
    if (!isRunning.value) return;
    const timer = setInterval(() => {
      left.value--;
      if (left.value === 0) isRunning.value = false;
    }, 1000);
    onCleanup(() => clearInterval(timer));
  });

  bindText(text, () => left.value);
  bindText(button, () => (isRunning.value ? 'Pause' : 'Start'));
  on(button, 'click', () => {
    if (left.value === 0) left.value = start;
    isRunning.value = !isRunning.value;
  });
});
