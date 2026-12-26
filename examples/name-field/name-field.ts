import { bindInput, bindText, define, signal } from 'swarupa';

define('name-field', ({ get }) => {
  const input = get('input');
  const name = signal(input.value);

  bindInput(input, 'value', name);
  bindText(get('output'), () => name.value || 'you');
});
