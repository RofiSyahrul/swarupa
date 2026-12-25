/**
 * https://alpinejs.dev/essentials/installation#as-a-module has the start.
 * https://alpinejs.dev/globals/alpine-store gives the list to code outside the HTML.
 */
import Alpine from 'alpinejs';
import type { Row } from '../../data.ts';
import type { Library } from '../../library.ts';

export const startCounters: Library['startCounters'] = () => Alpine.start();

/** Alpine sees that the elements left the page, and removes their listeners. */
export const removeCounters: Library['removeCounters'] = () =>
  document.querySelector('main')?.replaceChildren();

export const startRows: Library['startRows'] = (rows) => {
  Alpine.store('list', { rows });
  Alpine.start();
  const list = Alpine.store('list') as { rows: Row[] };

  return {
    add: (added) => {
      list.rows.push(...added);
    },
    renameEveryTenth: () => {
      for (const [index, row] of list.rows.entries()) {
        if (index % 10 === 0) row.name += ' (new)';
      }
    },
    removeEveryTenth: () => {
      list.rows = list.rows.filter((_, index) => index % 10 !== 0);
    },
    reverse: () => {
      list.rows.reverse();
    },
    moveFirstToEnd: () => {
      list.rows.push(...list.rows.splice(0, 1));
    },
  };
};
