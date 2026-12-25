/** Starts everything, but each operation does nothing. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';
import * as asleep from '../asleep/index.ts';

export const { startCounters } = plain;
export const removeCounters: Library['removeCounters'] = () => {};
export const startRows: Library['startRows'] = (rows) => {
  plain.startRows(rows);
  return asleep.startRows(rows);
};
