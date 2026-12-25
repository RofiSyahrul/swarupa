/** Removes the counters from the page. Their listeners stay on the document, but do nothing. */

import * as plain from '../../libraries/plain-javascript/index.ts';
import type { Library } from '../../library.ts';

let removed = false;

export const { startRows } = plain;
export const startCounters: Library['startCounters'] = () => {
  for (const counter of document.querySelectorAll('.counter')) {
    const output = counter.querySelector('output') as HTMLOutputElement;
    const add = () => {
      if (!removed) output.textContent = String(Number(output.textContent) + 1);
    };
    counter.querySelector('button')?.addEventListener('click', add);
    document.addEventListener('add-all', add);
  }
};
export const removeCounters: Library['removeCounters'] = () => {
  removed = true;
  document.querySelector('main')?.replaceChildren();
};
