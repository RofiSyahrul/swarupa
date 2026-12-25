/** Has its elements in shadow roots, and starts them. It has no cleanup, and its lists do nothing. */
import type { Library } from '../../library.ts';
import * as asleep from '../asleep/index.ts';

/** Returns the function that adds 1. */
function startCount({ shadowRoot }: Element) {
  const output = shadowRoot?.querySelector('output') as HTMLOutputElement;
  const add = () => {
    output.textContent = String(Number(output.textContent) + 1);
  };
  shadowRoot?.querySelector('button')?.addEventListener('click', add);
  return add;
}

export const startCounters: Library['startCounters'] = () => {
  for (const counter of document.querySelectorAll('.counter')) {
    document.addEventListener('add-all', startCount(counter));
  }
};

export const removeCounters: Library['removeCounters'] = () =>
  document.querySelector('main')?.replaceChildren();

export const startRows: Library['startRows'] = (rows) => {
  const list = document.querySelector('row-list')?.shadowRoot;
  for (const row of list?.querySelectorAll('.row') ?? []) startCount(row);
  return asleep.startRows(rows);
};
