import { bindText, define, savedSignal } from 'swarupa';

/** JSON has no dates, so the saved date is a text. */
function parseDate(saved: unknown): Date {
  const date = new Date(String(saved));
  if (Number.isNaN(date.getTime())) throw new Error('The saved text is not a date');
  return date;
}

const visit = savedSignal('last-visit', { parse: parseDate });

// This visit replaces the last one, so read the last one first.
const last = visit.value;
visit.value = new Date();

define('last-visit', ({ get }) => {
  const format = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'medium' });
  bindText(get('output'), () => (last ? format.format(last) : 'none'));
});
