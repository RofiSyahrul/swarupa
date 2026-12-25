/**
 * https://stimulus.hotwired.dev/handbook/managing-state has the counter with a value.
 * https://stimulus.hotwired.dev/reference/using-typescript has the form of the types.
 * Stimulus has no function for lists, so the controller changes the elements itself.
 */
import { Application, Controller } from '@hotwired/stimulus';
import type { Row } from '../../data.ts';
import type { Library } from '../../library.ts';

class Counter extends Controller {
  static targets = ['output'];
  static values = { count: Number };

  declare readonly outputTarget: HTMLOutputElement;
  declare countValue: number;

  add() {
    this.countValue++;
  }

  countValueChanged() {
    this.outputTarget.textContent = String(this.countValue);
  }
}

class RowList extends Controller {
  static targets = ['list', 'template', 'row', 'name'];

  declare readonly listTarget: HTMLUListElement;
  declare readonly templateTarget: HTMLTemplateElement;
  declare readonly rowTarget: HTMLLIElement;
  declare readonly rowTargets: HTMLLIElement[];
  declare readonly nameTargets: HTMLElement[];

  add({ detail }: CustomEvent<Row[]>) {
    // Each use of a target searches the full list again.
    const { content } = this.templateTarget;
    const rows = detail.map(({ name }) => {
      const row = content.cloneNode(true) as DocumentFragment;
      (row.querySelector('.name') as HTMLElement).textContent = name;
      return row;
    });
    this.listTarget.append(...rows);
  }

  rename() {
    for (const [index, name] of this.nameTargets.entries()) {
      if (index % 10 === 0) name.textContent += ' (new)';
    }
  }

  remove() {
    for (const [index, row] of this.rowTargets.entries()) {
      if (index % 10 === 0) row.remove();
    }
  }

  reverse() {
    this.listTarget.append(...this.rowTargets.reverse());
  }

  move() {
    this.listTarget.append(this.rowTarget);
  }
}

export const startCounters: Library['startCounters'] = () =>
  Application.start().register('counter', Counter);

/** Stimulus sees that the elements left the page, and removes their listeners. */
export const removeCounters: Library['removeCounters'] = () =>
  document.querySelector('main')?.replaceChildren();

export const startRows: Library['startRows'] = () => {
  const application = Application.start();
  application.register('counter', Counter);
  application.register('row-list', RowList);

  const list = document.querySelector('row-list');
  const send = (name: string, detail?: Row[]) =>
    void list?.dispatchEvent(new CustomEvent(`rows:${name}`, { detail }));

  return {
    add: (added) => send('add', added),
    renameEveryTenth: () => send('rename'),
    removeEveryTenth: () => send('remove'),
    reverse: () => send('reverse'),
    moveFirstToEnd: () => send('move'),
  };
};
