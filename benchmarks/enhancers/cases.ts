/** The cases. Their functions run in the page. */
import { counts, makeRows, SIZE } from './data.ts';
import { findItems, findPart } from './items.ts';
import type { Library, RowList } from './library.ts';

/** What the page shows for one counter or one row. A counter has no name. */
export interface Item {
  name: string;
  count: number;
}

interface Work {
  /** Only this has a time. It must not return a promise of the library, which can wait for a task. */
  run(): void | Promise<void>;
  /** What the page must show after `run`. */
  expected: Item[];
}

export interface Case {
  html: 'counters' | 'rows';
  /** What the case measures. */
  unit: 'ms' | 'bytes';
  prepare(library: Library): Work | Promise<Work>;
}

/** After this number of microtasks, work is too late. No library needs so many. */
const MICROTASKS = 20;

/** Wait until the microtasks are complete, but not for a later task. */
export async function settle(): Promise<void> {
  for (let i = 0; i < MICROTASKS; i++) await null;
}

/** For work that has no time: also wait for later tasks. */
const waitForTasks = () => new Promise((resolve) => setTimeout(resolve, 10));

const rows = makeRows(0);

const countersOnPage = () => counts.map((count) => ({ name: '', count }));
const rowsOnPage = () => rows.map(({ name }) => ({ name, count: 0 }));

const counterCase = (
  prepare: (library: Library) => Work['run'],
  change: (items: Item[]) => Item[],
): Case => ({
  html: 'counters',
  unit: 'ms',
  prepare: async (library) => {
    library.startCounters();
    await waitForTasks();
    const items = countersOnPage();
    return { run: prepare(library), expected: change(items) };
  },
});

/** Every third row has a count, so that the case finds a row that lost its state. */
const rowCase = (run: (list: RowList) => void, change: (items: Item[]) => Item[]): Case => ({
  html: 'rows',
  unit: 'ms',
  prepare: async (library) => {
    const list = library.startRows(rows);
    await waitForTasks();
    const items = rowsOnPage();
    const buttons = findItems().map((row) => findPart(row, 'button'));
    for (const [index, item] of items.entries()) {
      if (index % 3 !== 0) continue;
      buttons[index]?.click();
      item.count++;
    }
    await waitForTasks();
    return { run: () => void run(list), expected: change(items) };
  },
});

const startCounters = (unit: Case['unit']): Case => ({
  html: 'counters',
  unit,
  prepare: (library) => ({ run: () => void library.startCounters(), expected: countersOnPage() }),
});

const startRows = (unit: Case['unit']): Case => ({
  html: 'rows',
  unit,
  prepare: (library) => ({ run: () => void library.startRows(rows), expected: rowsOnPage() }),
});

const added = makeRows(SIZE);

export const cases: Record<string, Case> = {
  'Start 1,000 components': startCounters('ms'),
  'Start a list of 1,000 rows': startRows('ms'),
  'Update one value, 100 times in sequence': counterCase(
    () => {
      const counters = findItems().filter((_, i) => i % 10 === 0);
      const parts = counters.map((counter) => ({
        button: findPart(counter, 'button') as HTMLElement,
        output: findPart(counter, 'output') as HTMLElement,
      }));
      return async () => {
        for (const { button, output } of parts) {
          const before = output.textContent;
          button.click();
          // Not settle(), because its fixed number of microtasks takes longer than the work.
          for (let i = 0; i < MICROTASKS && output.textContent === before; i++) await null;
        }
      };
    },
    (items) =>
      items.map(({ name, count }, index) => ({
        name,
        count: index % 10 === 0 ? count + 1 : count,
      })),
  ),
  'Update 1,000 values with one event': counterCase(
    () => () => void document.dispatchEvent(new Event('add-all')),
    (items) => items.map(({ name, count }) => ({ name, count: count + 1 })),
  ),
  'Update every tenth row': rowCase(
    (list) => list.renameEveryTenth(),
    (items) =>
      items.map(({ name, count }, index) => ({
        name: index % 10 === 0 ? `${name} (new)` : name,
        count,
      })),
  ),
  'Add 1,000 rows': rowCase(
    (list) => list.add(added),
    (items) => [...items, ...added.map(({ name }) => ({ name, count: 0 }))],
  ),
  'Remove every tenth row': rowCase(
    (list) => list.removeEveryTenth(),
    (items) => items.filter((_, index) => index % 10 !== 0),
  ),
  'Reverse 1,000 rows': rowCase(
    (list) => list.reverse(),
    (items) => items.toReversed(),
  ),
  'Move the first row to the end': rowCase(
    (list) => list.moveFirstToEnd(),
    (items) => [...items.slice(1), ...items.slice(0, 1)],
  ),
  'Remove 1,000 components': counterCase(
    (library) => () => void library.removeCounters(),
    () => [],
  ),
  'Memory of 1,000 components': startCounters('bytes'),
  'Memory of 1,000 rows': startRows('bytes'),
};
