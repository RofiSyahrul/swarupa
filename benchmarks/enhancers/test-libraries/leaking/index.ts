/** Removes the counters from the page, but not their listeners on the document. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

export const { startCounters, startRows } = plain;
export const removeCounters: Library['removeCounters'] = () =>
  document.querySelector('main')?.replaceChildren();
