import { bindInput, bindText, define, signal } from 'swarupa';

define('code-field', ({ get }) => {
  const input = get('input');
  const code = signal(input.value.toUpperCase());

  bindInput(input, 'value', {
    get value() {
      return code.value;
    },
    set value(text) {
      code.value = text.toUpperCase();
    },
  });
  bindText(get('output'), () => code.value);
});
