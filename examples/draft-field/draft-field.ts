import { bindInput, bindText, define, effect, signal } from 'swarupa';

const KEY = 'draft';

// A browser can block the storage. Each use of it then throws an error.
function readDraft(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Saves a text that is not the one of the server, and says what happened. */
function saveDraft(text: string, serverText: string): string {
  try {
    if (text === serverText) {
      localStorage.removeItem(KEY);
      return 'There is no draft.';
    }
    localStorage.setItem(KEY, text);
    return `Saved in this browser: ${text.length} characters.`;
  } catch {
    return 'This browser cannot save the draft.';
  }
}

define('draft-field', ({ get }) => {
  const input = get('textarea');
  // The draft of the last visit, or the text of the server
  const text = signal(readDraft() ?? input.value);
  const status = signal('');

  bindInput(input, 'value', text);
  bindText(get('output'), () => status.value);
  effect(() => {
    status.value = saveDraft(text.value, input.defaultValue);
  });
});
