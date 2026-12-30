import { bindGroup, bindText, define, on, signal } from 'swarupa';

define('size-form', ({ get, query }) => {
  // The first value comes from the button that the server selected.
  const size = signal(query('input:checked')?.value ?? '');

  bindGroup(get('fieldset'), size);
  bindText(get('output'), () => size.value);
  // The Enter key sends a form without a button, and this form has nothing to send.
  on(get('form'), 'submit', (event) => event.preventDefault());
});
