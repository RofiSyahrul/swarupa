import { bindInput, bindStyle, define, signal } from 'swarupa';

define('volume-slider', ({ get }) => {
  const input = get('input');
  const volume = signal(input.valueAsNumber);

  bindInput(input, 'valueAsNumber', volume);
  bindStyle(get('.bar'), '--volume', () => `${volume.value}%`);
});
