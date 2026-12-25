/** Works, but writes an error to the console, as petite-vue and Stimulus do. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

export const { removeCounters, startRows } = plain;
export const startCounters: Library['startCounters'] = () => {
  plain.startCounters();
  console.error('A problem in a component');
};
