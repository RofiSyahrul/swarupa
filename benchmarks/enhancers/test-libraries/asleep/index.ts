/** Starts nothing. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

export const { removeCounters } = plain;
export const startCounters: Library['startCounters'] = () => {};
export const startRows: Library['startRows'] = () => ({
  add: () => {},
  renameEveryTenth: () => {},
  removeEveryTenth: () => {},
  reverse: () => {},
  moveFirstToEnd: () => {},
});
