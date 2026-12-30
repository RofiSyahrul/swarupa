import {
  bindAttr,
  bindText,
  define,
  delegate,
  each,
  effect,
  flush,
  getAbortSignal,
  on,
  onCleanup,
  signal,
} from 'swarupa';
import type { SearchResult } from './search.ts';

const APPLE = /Mac|iPhone|iPad/;
/** The time in milliseconds after the last key. Each search is a request. */
const WAIT = 150;
const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

async function request(query: string, stopped: AbortSignal): Promise<SearchResult[]> {
  const response = await fetch(`/search.json?query=${encodeURIComponent(query)}`, {
    signal: stopped,
  });
  if (!response.ok) throw new Error(`The server answered with ${response.status}`);
  return response.json();
}

define('site-search', ({ get, queryAll }) => {
  const dialog = get('dialog');
  const input = get('input');
  const results = signal<SearchResult[]>([]);
  const message = signal('');
  /** The text that the user looks for. After an error it is undefined, so the same text can work again. */
  const query = signal<string | undefined>('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastSearch = Promise.resolve();

  if (APPLE.test(navigator.platform)) get('kbd').textContent = '⌘K';

  async function load(text: string, stopped: AbortSignal) {
    try {
      const found = text ? await request(text, stopped) : [];
      results.value = found;
      const count = found.length === 1 ? '1 result' : `${found.length || 'No'} results`;
      message.value = text && count;
    } catch {
      // A new search stopped this one, and shows its own results.
      if (stopped.aborted) return;
      results.value = [];
      query.value = undefined;
      message.value = 'The search does not work now. Try again later.';
    }
  }

  /** Resolves when the results of the text in the field are ready. */
  function search(): Promise<void> {
    clearTimeout(timer);
    query.value = input.value.trim();
    flush();
    return lastSearch;
  }

  function open() {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
  }

  bindText(get('.message'), () => message.value);
  each(
    get('.results'),
    () => results.value,
    ({ path }) => path,
    (row, result) => {
      bindAttr(row.get('a'), 'href', () => result.value.path);
      bindText(row.get('.title'), () => result.value.title);
      bindText(row.get('.excerpt'), () => result.value.excerpt);
    },
  );

  effect(() => {
    if (query.value !== undefined) lastSearch = load(query.value, getAbortSignal());
  });
  onCleanup(() => clearTimeout(timer));
  on(get('.open'), 'click', open);
  on(get('.close'), 'click', () => dialog.close());
  on(document, 'keydown', (event) => {
    if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
    event.preventDefault();
    open();
  });
  on(input, 'input', () => {
    clearTimeout(timer);
    timer = setTimeout(search, WAIT);
  });
  on(get('form'), 'submit', async (event) => {
    event.preventDefault();
    const text = input.value;
    await search();
    if (!dialog.open || input.value !== text) return;
    flush();
    queryAll('.results a')[0]?.click();
  });
  on(dialog, 'keydown', (event) => {
    const step = STEPS[event.key];
    if (!step) return;
    const stops: HTMLElement[] = [input, ...queryAll('.results a')];
    const index = stops.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    stops[Math.max(0, index + step)]?.focus();
  });
  // The header stays on the page during a navigation, so the dialog must close.
  // Until the swap it is open, because the title of the result moves to the new page.
  on(document, 'astro:before-swap', () => dialog.close());
  delegate(dialog, 'click', 'a', (_event, link) => {
    if (link.pathname === location.pathname) dialog.close();
  });
  // The dialog has no padding, so only a press outside of its content has the dialog as target.
  // A selection of text can start in the field and end outside.
  let isPressOutside = false;
  on(dialog, 'pointerdown', ({ target }) => {
    isPressOutside = target === dialog;
  });
  on(dialog, 'click', ({ target }) => {
    if (target === dialog && isPressOutside) dialog.close();
  });
});
