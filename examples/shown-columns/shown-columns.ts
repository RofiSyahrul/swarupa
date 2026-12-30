import { bindAttr, bindInput, define, savedSignal } from 'swarupa';

/** The data can come from an old version of the page, or from another script. */
function parseNames(saved: unknown): string[] {
  if (Array.isArray(saved) && saved.every((name) => typeof name === 'string')) return saved;
  throw new Error('The saved columns are not a list of names');
}

const hidden = savedSignal('hidden-columns', { parse: parseNames });

define('shown-columns', ({ queryAll }) => {
  const inputs = queryAll('input');
  // The user can change a checkbox before the script runs.
  hidden.value ??= inputs.filter(({ checked }) => !checked).map(({ name }) => name);
  const isShown = (name: string) => !hidden.value?.includes(name);

  for (const input of inputs) {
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
