import {
  bindAttr,
  bindInput,
  bindText,
  computed,
  define,
  each,
  effect,
  getJson,
  on,
  signal,
} from 'swarupa';
import {
  type Column,
  countOf,
  directionOf,
  nextSort,
  type Planet,
  planetsOf,
  queryOf,
  textOf,
} from './planet-table.shared.ts';

define('planet-table', ({ host, get, queryAll }) => {
  const form = get('form');
  const input = get('input');
  const filter = get('button.filter');
  // The page has only the rows that match. A new filter can need the other ones.
  const planets = getJson<Planet[]>(host, 'planets');
  const text = signal(input.value);
  const sort = signal(filter.value);
  const visible = computed(() => planetsOf(planets, { text: text.value, sort: sort.value }));

  bindInput(input, 'value', text);
  bindAttr(filter, 'value', () => sort.value);
  bindText(get('[role=status]'), () => countOf(visible.value.length));
  bindAttr(get('.empty'), 'hidden', () => visible.value.length > 0);
  // The rows follow each key, so the form has nothing to send.
  on(form, 'submit', (event) => event.preventDefault());

  for (const header of queryAll('thead th')) {
    const column = header.dataset.column as Column;
    bindAttr(header, 'aria-sort', () => directionOf(sort.value, column));
  }
  for (const button of queryAll('thead button')) {
    const column = button.closest('th')?.dataset.column as Column;
    bindAttr(button, 'value', () => nextSort(sort.value, column));
    on(button, 'click', (event) => {
      event.preventDefault();
      sort.value = nextSort(sort.value, column);
    });
  }

  each(
    get('tbody'),
    () => visible.value,
    (planet) => planet.name,
    ({ queryAll }, planet) => {
      for (const cell of queryAll('[data-cell]')) {
        bindText(cell, () => textOf(planet.value[cell.dataset.cell as Column]));
      }
    },
  );

  // A reload or a shared link shows the same view. The user can type before the script runs.
  let written = queryOf({ text: input.defaultValue, sort: sort.value });
  effect(() => {
    const query = queryOf({ text: text.value, sort: sort.value });
    // During a navigation, the address can be the one of another page already.
    if (query === written || !form.action.endsWith(location.pathname)) return;
    history.replaceState(history.state, '', query || location.pathname);
    written = query;
  });
});
