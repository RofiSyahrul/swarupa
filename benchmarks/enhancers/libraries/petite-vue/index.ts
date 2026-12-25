/**
 * https://github.com/vuejs/petite-vue#components has the function `Counter`.
 * https://github.com/vuejs/petite-vue#global-state-management has `reactive()`.
 */
import { createApp, reactive } from 'petite-vue';
import type { Library } from '../../library.ts';

function Counter(count: number) {
  return {
    count,
    add() {
      this.count++;
    },
    listen() {
      document.addEventListener('add-all', this.add);
    },
    stop() {
      document.removeEventListener('add-all', this.add);
    },
  };
}

const app = createApp({ Counter });

export const startCounters: Library['startCounters'] = () => app.mount();

export const removeCounters: Library['removeCounters'] = () => {
  app.unmount();
  document.querySelector('main')?.replaceChildren();
};

export const startRows: Library['startRows'] = (rows) => {
  const list = reactive({ rows });
  createApp({ list }).mount();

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
