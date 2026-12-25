import type { Row } from './data.ts';

/** The operations on a list that started. `Row.id` is the key of a row. */
export interface RowList {
  /** Add rows after the last one. */
  add(rows: Row[]): void;
  /** Add " (new)" to the name of the rows 0, 10, 20 and so on. */
  renameEveryTenth(): void;
  /** Remove the rows 0, 10, 20 and so on. */
  removeEveryTenth(): void;
  reverse(): void;
  moveFirstToEnd(): void;
}

/**
 * What the `index.ts` of each folder in `libraries/` exports. Use the code that the documentation of
 * the library recommends. All work must be complete after the microtasks.
 */
export interface Library {
  /**
   * Start each `.counter`. Its count begins with the number in `output`. A click on its `button` and
   * an `add-all` event of the document each add 1.
   */
  startCounters(): void;
  /**
   * Remove all counters from the page, and undo their work. No listener for `add-all` can stay on the
   * document or the window, also not one that all counters share.
   */
  removeCounters(): void;
  /** Start the list. `rows` has its data. Each `.row` counts the clicks on its `button`. */
  startRows(rows: Row[]): RowList;
}

/** What `html.ts` in the folder can export, if the library needs other HTML. */
export interface Html {
  counters?(counts: number[]): string;
  rows?(rows: Row[]): string;
}
