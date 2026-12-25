/** The code in the page: it runs one case of one library, and checks what the page shows. */
import { cases, type Item, settle } from './cases.ts';
import { findItems, findPart, textOf } from './items.ts';
import type { Library } from './library.ts';

export interface Times {
  /** The time in ms until the microtasks of the library are complete. */
  script: number;
  /** `script`, and the time of the browser for style and layout. */
  total: number;
}

export interface Page {
  prepare(name: string): Promise<void>;
  /** Run the case, and compare the page with the expected result. */
  run(): Promise<Times>;
  /** Use the page as a user does, and compare it again. */
  use(): Promise<void>;
}

const readPage = () =>
  findItems().map((item) => {
    const name = findPart(item, '.name')?.textContent ?? '';
    return `${name} ${findPart(item, 'output')?.textContent}`.trim();
  });

function compare(actual: string[], expected: string[], time: string) {
  if (actual.length !== expected.length) {
    throw new Error(`${time}, the page has ${actual.length} items, expected ${expected.length}`);
  }
  const index = actual.findIndex((text, i) => text !== expected[i]);
  if (index < 0) return;
  throw new Error(`${time}, item ${index} is "${actual[index]}", expected "${expected[index]}"`);
}

const describe = ({ name, count }: Item) => `${name} ${count}`.trim();

/** The browser calculates style and layout before it can answer. */
const layOut = () => document.body.getBoundingClientRect().height;

export function createPage(library: Library): Page {
  let run: () => void | Promise<void>;
  let expected: Item[];
  let items: Element[];

  return {
    prepare: async (name) => {
      const found = cases[name];
      if (!found) throw new Error(`There is no case "${name}"`);
      ({ run, expected } = await found.prepare(library));
      items = findItems();
      // The memory of the runner itself must not change during the case.
      readPage();
      await settle();
      layOut();
    },
    run: async () => {
      const start = performance.now();
      await run();
      await settle();
      const script = performance.now() - start;
      layOut();
      const total = performance.now() - start;
      compare(readPage(), expected.map(describe), 'After the case');
      return { script, total };
    },
    use: async () => {
      const removed = items.filter((element) => !element.isConnected);
      const before = removed.map(textOf);
      for (const item of findItems()) findPart(item, 'button')?.click();
      document.dispatchEvent(new Event('add-all'));
      await settle();
      const counted = expected.map(({ name, count }) =>
        // The event is only for the counters, which have no name.
        describe({ name, count: count + (name ? 1 : 2) }),
      );
      compare(readPage(), counted, 'After a click on each button');
      const after = removed.map(textOf);
      compare(after, before, 'After an event, outside the page');
    },
  };
}
