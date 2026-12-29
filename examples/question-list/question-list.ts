import { define, delegate } from 'swarupa';

define('question-list', ({ host }) => {
  delegate(
    host,
    'toggle',
    'details',
    (_event, details) => {
      if (details.open) details.classList.add('is-read');
    },
    // `toggle` does not bubble, so the host gets it only on its way down.
    { capture: true },
  );
});
