/** The code that `packages/swarupa/README.md` recommends. */
import { bindText, define, each, on, type SetupContext, type Signal, signal } from 'swarupa';
import type { Row } from '../../data.ts';
import type { Library } from '../../library.ts';

function startCount(get: SetupContext['get']): Signal<number> {
  const output = get('output');
  const count = signal(Number(output.textContent));
  on(get('button'), 'click', () => count.value++);
  bindText(output, () => count.value);
  return count;
}

export const startCounters: Library['startCounters'] = () =>
  define('click-counter', ({ get }) => {
    const count = startCount(get);
    on(document, 'add-all', () => count.value++);
  });

export const removeCounters: Library['removeCounters'] = () =>
  document.querySelector('main')?.replaceChildren();

export const startRows: Library['startRows'] = (initial) => {
  const rows = signal<readonly Row[]>(initial);

  define('row-list', ({ get }) => {
    each(
      get('ul'),
      () => rows.value,
      (row) => row.id,
      ({ get }, row) => {
        bindText(get('.name'), () => row.value.name);
        startCount(get);
      },
    );
  });

  return {
    add: (added) => {
      rows.value = [...rows.value, ...added];
    },
    renameEveryTenth: () => {
      rows.value = rows.value.map((row, index) =>
        index % 10 === 0 ? { ...row, name: `${row.name} (new)` } : row,
      );
    },
    removeEveryTenth: () => {
      rows.value = rows.value.filter((_, index) => index % 10 !== 0);
    },
    reverse: () => {
      rows.value = rows.value.toReversed();
    },
    moveFirstToEnd: () => {
      rows.value = [...rows.value.slice(1), ...rows.value.slice(0, 1)];
    },
  };
};
