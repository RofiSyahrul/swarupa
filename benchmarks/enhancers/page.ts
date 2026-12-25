/** The code in the page: it runs one case of one library, and checks what the page shows. */
import { cases, type Item, settle } from './cases.ts';
import { findItems, findPart } from './items.ts';
import type { Library } from './library.ts';

declare global {
  /** `getEventListeners()` of the developer tools. The runner puts it on the page. */
  var listenersOf: (target: EventTarget) => Record<string, unknown[]>;
}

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

/** A listener on the window can also get an event of the document. */
function checkListeners() {
  const listeners = [document, window].flatMap((target) => listenersOf(target)['add-all'] ?? []);
  if (listeners.length === 0) return;
  throw new Error(
    `After the case, the page has ${listeners.length} listeners for "add-all", expected 0`,
  );
}

const describe = ({ name, count }: Item) => `${name} ${count}`.trim();

/** The browser calculates style and layout before it can answer. */
const layOut = () => document.body.getBoundingClientRect().height;

export function createPage(library: Library): Page {
  let run: () => void | Promise<void>;
  let expected: Item[];

  return {
    prepare: async (name) => {
      const found = cases[name];
      if (!found) throw new Error(`There is no case "${name}"`);
      ({ run, expected } = await found.prepare(library));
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
      if (expected.length === 0) checkListeners();
      return { script, total };
    },
    use: async () => {
      for (const item of findItems()) findPart(item, 'button')?.click();
      document.dispatchEvent(new Event('add-all'));
      await settle();
      const counted = expected.map(({ name, count }) =>
        // The event is only for the counters, which have no name.
        describe({ name, count: count + (name ? 1 : 2) }),
      );
      compare(readPage(), counted, 'After a click on each button');
    },
  };
}
