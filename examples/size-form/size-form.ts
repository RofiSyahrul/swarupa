import { bindText, define, on, readOnEvent } from 'swarupa';

define('size-form', ({ get }) => {
  const form = get('form');
  const readSize = () => String(new FormData(form).get('size') ?? '');
  const size = readOnEvent(form, 'change', readSize);

  bindText(get('output'), () => size.value);
  // The Enter key sends a form without a button, and this form has nothing to send.
  on(form, 'submit', (event) => event.preventDefault());
});
