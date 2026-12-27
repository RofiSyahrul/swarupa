import { bindText, define, on, signal } from 'swarupa';

define('size-form', ({ get }) => {
  const form = get('form');
  const readSize = () => String(new FormData(form).get('size') ?? '');
  const size = signal(readSize());

  on(form, 'change', () => {
    size.value = readSize();
  });
  bindText(get('output'), () => size.value);
  // The Enter key sends a form without a button, and this form has nothing to send.
  on(form, 'submit', (event) => event.preventDefault());
});
