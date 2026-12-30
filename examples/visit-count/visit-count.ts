import { bindText, define, savedSignal } from 'swarupa';

function parseCount(saved: unknown): number {
  if (typeof saved !== 'number') throw new Error('The saved count is not a number');
  return saved;
}

const visits = savedSignal('visits', { parse: parseCount, storage: () => sessionStorage });

// At the top of the file, this runs one time for each load of the page.
visits.value = (visits.value ?? 0) + 1;

define('visit-count', ({ get }) => {
  bindText(get('output'), () => visits.value ?? 1);
});
