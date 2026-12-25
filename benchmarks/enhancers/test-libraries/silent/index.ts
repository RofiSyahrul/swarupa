/** Does all work correctly, but leaves two listeners that change nothing on the page. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

const doNothing = () => {};

export const { removeCounters, startRows } = plain;
export const startCounters: Library['startCounters'] = () => {
  plain.startCounters();
  document.addEventListener('add-all', doNothing);
  window.addEventListener('add-all', doNothing, { capture: true });
};
