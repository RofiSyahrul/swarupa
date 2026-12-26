import { bindInput, bindText, define, on, signal } from 'swarupa';

define('name-field', ({ get }) => {
  const input = get('input');
  const name = signal(input.value);

  bindInput(input, 'value', name);
  bindText(get('output'), () => name.value || 'you');
  // The Enter key sends a form with one field, and this form has nothing to send.
  on(get('form'), 'submit', (event) => event.preventDefault());
});
