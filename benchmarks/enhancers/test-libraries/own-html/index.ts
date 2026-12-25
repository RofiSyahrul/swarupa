/** Works only with the HTML of its own folder. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

export const { removeCounters, startRows } = plain;
export const startCounters: Library['startCounters'] = () => {
  if (document.querySelector('.own')) plain.startCounters();
};
