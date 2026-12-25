/** Does all work correctly, but also has an error. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

const error = new Error('A problem in a component');

export const { removeCounters } = plain;
export const startCounters: Library['startCounters'] = () => {
  plain.startCounters();
  reportError(error);
};
export const startRows: Library['startRows'] = (rows) => {
  setTimeout(() => {
    throw error;
  });
  return plain.startRows(rows);
};
