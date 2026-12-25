/** Direct code for each operation, as a person writes it without a library. */
import type { Library } from '../../library.ts';

function startCount(element: ParentNode) {
  const output = element.querySelector('output') as HTMLOutputElement;
  let count = Number(output.textContent);
  const add = () => {
    count++;
    output.textContent = String(count);
  };
  element.querySelector('button')?.addEventListener('click', add);
  return add;
}

const counters = new AbortController();

export const startCounters: Library['startCounters'] = () => {
  for (const counter of document.querySelectorAll('.counter')) {
    document.addEventListener('add-all', startCount(counter), { signal: counters.signal });
  }
};

export const removeCounters: Library['removeCounters'] = () => {
  counters.abort();
  document.querySelector('main')?.replaceChildren();
};

export const startRows: Library['startRows'] = () => {
  const list = document.querySelector('ul') as HTMLUListElement;
  const { content } = list.querySelector('template') as HTMLTemplateElement;
  const rows = () => [...list.querySelectorAll('.row')];
  const everyTenth = () => rows().filter((_, index) => index % 10 === 0);
  for (const row of rows()) startCount(row);

  return {
    add: (added) => {
      const elements = added.map(({ name }) => {
        const row = content.cloneNode(true) as DocumentFragment;
        (row.querySelector('.name') as HTMLElement).textContent = name;
        startCount(row);
        return row;
      });
      list.append(...elements);
    },
    renameEveryTenth: () => {
      for (const name of everyTenth().map((row) => row.querySelector('.name') as HTMLElement)) {
        name.textContent += ' (new)';
      }
    },
    removeEveryTenth: () => {
      for (const row of everyTenth()) row.remove();
    },
    reverse: () => list.append(...rows().reverse()),
    moveFirstToEnd: () => list.append(list.querySelector('.row') as HTMLElement),
  };
};
