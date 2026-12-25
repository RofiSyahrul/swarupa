/** Finds the counters and the rows on the page, also in open shadow roots. */

const ITEMS = '.counter, .row';

/** Where the element has its content. No library here uses a slot, which needs both. */
const rootOf = (element: Element): ParentNode => element.shadowRoot ?? element;

export function findItems(): Element[] {
  const list = document.querySelector('row-list');
  return [...(list ? rootOf(list) : document).querySelectorAll(ITEMS)];
}

export const findPart = (item: Element, selector: 'button' | 'output' | '.name') =>
  rootOf(item).querySelector<HTMLElement>(selector);

export const textOf = (item: Element): string => rootOf(item).textContent ?? '';
