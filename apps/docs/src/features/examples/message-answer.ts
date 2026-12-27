export const MESSAGE_RESULT = {
  title: 'Answer to your message',
  description: 'The server checked the message of the example form. It stored nothing.',
  path: '/examples/contact-form/result',
  isHidden: true,
};

/** The section of the documentation with the form. */
export const MESSAGE_FORM = '/guide/forms#send-the-form';

const EMAIL = /^[^\s@]+@[^\s@]+$/;

/** The browser accepts a text of only spaces, and other code can send each text. */
export function isMessage(form: FormData): boolean {
  const read = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  return EMAIL.test(read('email')) && read('message') !== '';
}
