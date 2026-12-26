import { bindInput, bindText, define, signal, untracked } from 'swarupa';

define('change-log', ({ get }) => {
  const noteInput = get('input');
  const stateInput = get('select');
  const note = signal(noteInput.value);
  const state = signal(stateInput.value);
  bindInput(noteInput, 'value', note);
  bindInput(stateInput, 'value', state);

  // The text follows the state only. A new note waits for the next change of the state.
  bindText(get('output'), () => {
    const text = untracked(() => note.value);
    return text ? `${state.value} (${text})` : state.value;
  });
});
