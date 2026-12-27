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

function saveDraft(text: string): boolean {
  try {
    localStorage.setItem(KEY, text);
    return true;
  } catch {
    return false;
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
    status.value = saveDraft(text.value)
      ? `Saved in this browser: ${text.value.length} characters.`
      : 'This browser blocks the storage, so the draft is not saved.';
  });
});
