import { define, on } from 'swarupa';
import { matches } from './city-filter.shared.ts';

define('city-filter', ({ get, queryAll }) => {
  const input = get('input');
  const list = get('ul');

  on(input, 'input', () => {
    const text = input.value;
    for (const row of queryAll('li')) {
      row.hidden = !matches(row.textContent, text);
    }
    list.scrollTop = 0;
  });
});
