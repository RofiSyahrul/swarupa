import { bindAttr, bindText, define, on, signal } from 'swarupa';

define('contact-form', ({ get }) => {
  const form = get('form');
  const status = signal('');
  const isSending = signal(false);

  bindText(get('output'), () => status.value);
  bindAttr(get('button'), 'disabled', () => isSending.value);

  on(form, 'submit', async (event) => {
    event.preventDefault();
    isSending.value = true;
    status.value = '';
    try {
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form) });
      status.value = response.ok ? 'Sent.' : 'The server refused the message.';
    } catch {
      status.value = 'There is no connection. Try again.';
    } finally {
      isSending.value = false;
    }
  });
});
