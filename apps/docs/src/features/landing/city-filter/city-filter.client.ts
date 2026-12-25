import { define, on } from 'swarupa';
import { matches } from './city-filter.ts';

define('city-filter', ({ get, queryAll }) => {
  const input = get('input');

  on(input, 'input', () => {
    const text = input.value;
    for (const row of queryAll('li')) {
      row.hidden = !matches(row.textContent, text);
    }
  });
});
