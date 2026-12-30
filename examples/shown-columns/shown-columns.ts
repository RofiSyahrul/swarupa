import { bindAttr, bindInput, define, savedSignal } from 'swarupa';

/** An old version of the page, or another script, can have saved different data. */
function parseNames(saved: unknown): string[] {
  if (Array.isArray(saved) && saved.every((name) => typeof name === 'string')) return saved;
  throw new Error('The saved columns are not a list of names');
}

const hidden = savedSignal('hidden-columns', { parse: parseNames });

define('shown-columns', ({ queryAll }) => {
  const isShown = (name: string) => !hidden.value?.includes(name);

  for (const input of queryAll('input')) {
    bindInput(input, 'checked', {
      get value() {
        return isShown(input.name);
      },
      set value(next) {
        const others = hidden.value?.filter((name) => name !== input.name) ?? [];
        hidden.value = next ? others : [...others, input.name];
      },
    });
  }
  for (const cell of queryAll('[data-column]')) {
    bindAttr(cell, 'hidden', () => !isShown(cell.dataset.column ?? ''));
  }
});
