import {
  type Answer,
  type Booking,
  checkBooking,
  type Errors,
} from 'swarupa-examples/booking-form/booking-form.shared.ts';

export const BOOKING_RESULT = {
  title: 'Answer to your booking',
  description: 'The server checked the booking of the demo form. It stored nothing.',
  path: '/demos/form/result',
};

/** Only the server knows which workshops are full. A real one reads this from its database. */
export const WORKSHOPS: Record<string, { title: string; isFull: boolean }> = {
  basket: { title: 'Basket weaving', isFull: true },
  bookbinding: { title: 'Bookbinding', isFull: false },
  bread: { title: 'Bread baking', isFull: false },
};

/** The answer of the server to a booking. It uses the rules of the browser and its own data. */
export function answerTo(booking: Booking): Answer {
  const workshop = Object.hasOwn(WORKSHOPS, booking.workshop)
    ? WORKSHOPS[booking.workshop]
    : undefined;
  const errors: Errors = checkBooking({ ...booking, workshop: workshop ? booking.workshop : '' });
  if (workshop?.isFull) errors.workshop = 'This workshop is full. Select another one.';
  if (!workshop || Object.keys(errors).length > 0) return { errors, message: '' };
  const seats = booking.seats === '1' ? '1 seat' : `${booking.seats} seats`;
  return {
    errors,
    message: `${booking.name}, your booking for “${workshop.title}” with ${seats} is correct.`,
  };
}
