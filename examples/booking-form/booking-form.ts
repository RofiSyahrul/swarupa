import { bindAttr, bindText, computed, define, on, signal } from 'swarupa';
import {
  type Answer,
  checkBooking,
  type Errors,
  FIELDS,
  type Field,
  readBooking,
} from './booking-form.shared.ts';

const NO_ANSWER: Answer = { errors: {}, message: '' };

define('booking-form', ({ get }) => {
  const form = get('form');
  const inputOf = (field: Field) => get(`[name="${field}"]`);
  const booking = signal(readBooking(new FormData(form)));
  /** The fields that the user left. The other ones show no error yet. */
  const left = signal<readonly Field[]>([]);
  const answer = signal(NO_ANSWER);
  const isSending = signal(false);
  const errors = computed<Errors>(() => ({
    ...answer.value.errors,
    ...checkBooking(booking.value),
  }));

  // The script shows the errors now, and not the browser.
  form.noValidate = true;

  for (const field of FIELDS) {
    const input = inputOf(field);
    const error = () => (left.value.includes(field) && errors.value[field]) || '';
    bindText(get(`#booking-${field}-error`), error);
    bindAttr(input, 'aria-invalid', () => (error() ? 'true' : null));
    on(input, 'blur', () => {
      if (!left.value.includes(field)) left.value = [...left.value, field];
    });
  }
  on(form, 'input', () => {
    booking.value = readBooking(new FormData(form));
    // The answer was for the old values.
    answer.value = NO_ANSWER;
  });

  bindText(get('button'), () => (isSending.value ? 'Sending …' : 'Book'));
  bindText(get('.answer'), () => answer.value.message);

  /** Show all errors, and go to the first one. Returns true if there is one. */
  const showErrors = () => {
    left.value = FIELDS;
    const first = FIELDS.find((field) => errors.value[field]);
    if (first) inputOf(first).focus();
    return first !== undefined;
  };

  on(form, 'submit', async (event) => {
    event.preventDefault();
    if (isSending.value || showErrors()) return;
    isSending.value = true;
    const sent = booking.value;
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { accept: 'application/json' },
      });
      const next = (await response.json()) as Answer;
      // The user can change a field before the answer comes.
      if (booking.value !== sent) return;
      answer.value = next;
      showErrors();
    } catch {
      answer.value = { errors: {}, message: 'The server did not answer. Try again later.' };
    } finally {
      isSending.value = false;
    }
  });
});
