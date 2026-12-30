/** The browser and the server use these rules. */

export const FIELDS = ['name', 'email', 'workshop', 'seats'] as const;

export type Field = (typeof FIELDS)[number];
/** The texts of the form, before a check. */
export type Booking = Record<Field, string>;
export type Errors = Partial<Record<Field, string>>;

/** What the server says about a booking. The message is empty if there are errors. */
export interface Answer {
  errors: Errors;
  message: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+$/;
const SEATS = /^[1-4]$/;

const RULES: Record<Field, { isCorrect: (text: string) => boolean; message: string }> = {
  name: { isCorrect: Boolean, message: 'Write your name.' },
  email: {
    isCorrect: (text) => EMAIL.test(text),
    message: 'Write an email address, such as luffy@example.com.',
  },
  workshop: { isCorrect: Boolean, message: 'Select a workshop.' },
  seats: { isCorrect: (text) => SEATS.test(text), message: 'Write a number from 1 to 4.' },
};

export function readBooking(form: FormData): Booking {
  const read = (field: Field) => {
    const value = form.get(field);
    return typeof value === 'string' ? value.trim().slice(0, 100) : '';
  };
  return {
    name: read('name'),
    email: read('email'),
    workshop: read('workshop'),
    seats: read('seats'),
  };
}

/** The errors that need no server. */
export const checkBooking = (booking: Booking): Errors =>
  Object.fromEntries(
    FIELDS.filter((field) => !RULES[field].isCorrect(booking[field])).map((field) => [
      field,
      RULES[field].message,
    ]),
  );
