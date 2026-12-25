/**
 * https://github.github.io/catalyst/guide/your-first-component and
 * https://github.github.io/catalyst/guide/targets have the form without decorators.
 * https://github.github.io/catalyst/guide/lifecycle-hooks has the listener on the document.
 * Catalyst has no function for lists, so the controller changes the elements itself.
 * The targets are public, as in the documentation.
 */
import { controller, findTarget, findTargets } from '@github/catalyst';
import type { Row } from '../../data.ts';
import type { Library, RowList } from '../../library.ts';

class CountElement extends HTMLElement {
  #count = 0;

  get output() {
    return findTarget(this, 'output') as HTMLOutputElement;
  }

  connectedCallback() {
    this.#count = Number(this.output.textContent);
  }

  add() {
    this.#count++;
    this.output.textContent = String(this.#count);
  }
}

class ClickCounterElement extends CountElement {
  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('add-all', this);
  }

  disconnectedCallback() {
    document.removeEventListener('add-all', this);
  }

  handleEvent() {
    this.add();
  }
}

class ListRowElement extends CountElement {
  get label() {
    return findTarget(this, 'label') as HTMLElement;
  }
}

class RowListElement extends HTMLElement implements RowList {
  get list() {
    return findTarget(this, 'list') as HTMLUListElement;
  }

  get template() {
    return findTarget(this, 'template') as HTMLTemplateElement;
  }

  get items() {
    return findTargets(this, 'items');
  }

  get rows() {
    return findTargets(this, 'rows') as ListRowElement[];
  }

  add(added: Row[]) {
    // Each use of a target searches the full list again.
    const { content } = this.template;
    const items = added.map(({ name }) => {
      const item = document.importNode(content, true);
      (item.querySelector('list-row') as ListRowElement).label.textContent = name;
      return item;
    });
    this.list.append(...items);
  }

  renameEveryTenth() {
    for (const [index, row] of this.rows.entries()) {
      if (index % 10 === 0) row.label.textContent += ' (new)';
    }
  }

  removeEveryTenth() {
    for (const [index, item] of this.items.entries()) {
      if (index % 10 === 0) item.remove();
    }
  }

  reverse() {
    this.list.append(...this.items.reverse());
  }

  moveFirstToEnd() {
    this.list.append(...this.items.slice(0, 1));
  }
}

export const startCounters: Library['startCounters'] = () =>
  controller('click-counter')(ClickCounterElement);

export const removeCounters: Library['removeCounters'] = () =>
  document.querySelector('main')?.replaceChildren();

export const startRows: Library['startRows'] = () => {
  controller('list-row')(ListRowElement);
  controller('row-list')(RowListElement);
  return document.querySelector('row-list') as RowListElement;
};
