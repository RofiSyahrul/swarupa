import { bindInput, bindText, define, savedSignal } from 'swarupa';

const draft = savedSignal('draft');

define('draft-field', ({ get }) => {
  const input = get('textarea');
  const text = {
    get value() {
      return draft.value ?? input.defaultValue;
    },
    // The text of the server is not a draft. A later text of the server can thus replace it.
    set value(next) {
      draft.value = next === input.defaultValue ? null : next;
    },
  };

  // The user can type before the script runs.
  if (input.value !== input.defaultValue) text.value = input.value;
  bindInput(input, 'value', text);
  bindText(get('output'), () =>
    draft.value === null
      ? 'There is no draft.'
      : `Your draft has ${draft.value.length} characters.`,
  );
});
