/**
 * https://lit.dev/docs/ssr/client-usage has this start. The first import must come before `lit`.
 * The elements then use the shadow roots from the server.
 */
import '@lit-labs/ssr-client/lit-element-hydrate-support.js';
import type { Library } from '../../library.ts';
import { ClickCounter, ListRow, RowList } from './components.ts';

export const startCounters: Library['startCounters'] = () =>
  customElements.define('click-counter', ClickCounter);

export const removeCounters: Library['removeCounters'] = () =>
  document.querySelector('main')?.replaceChildren();

export const startRows: Library['startRows'] = (rows) => {
  const list = document.querySelector('row-list') as RowList;
  // The first render must have the same data as the server.
  list.rows = rows;
  customElements.define('row-list', RowList);
  customElements.define('list-row', ListRow);

  return {
    add: (added) => {
      list.rows = [...list.rows, ...added];
    },
    renameEveryTenth: () => {
      list.rows = list.rows.map((row, index) =>
        index % 10 === 0 ? { ...row, name: `${row.name} (new)` } : row,
      );
    },
    removeEveryTenth: () => {
      list.rows = list.rows.filter((_, index) => index % 10 !== 0);
    },
    reverse: () => {
      list.rows = list.rows.toReversed();
    },
    moveFirstToEnd: () => {
      list.rows = [...list.rows.slice(1), ...list.rows.slice(0, 1)];
    },
  };
};
