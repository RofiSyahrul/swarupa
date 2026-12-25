import { actions } from 'astro:actions';
import { bindAttr, bindText, define, delegate, each, flush, on, onCleanup, signal } from 'swarupa';
import type { SearchResult } from './search.ts';

const APPLE = /Mac|iPhone|iPad/;
/** The time in milliseconds after the last key. Each search is a request. */
const WAIT = 150;
const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

/** The results from the server, or undefined if there is an error on the way or on the server. */
async function request(query: string): Promise<SearchResult[] | undefined> {
  try {
    return (await actions.search({ query })).data;
  } catch {
    return undefined;
  }
}

define('site-search', ({ get, queryAll }) => {
  const dialog = get('dialog');
  const input = get('input');
  const results = signal<SearchResult[]>([]);
  const message = signal('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The query of the last request. Its answer is the only one that counts. */
  let lastQuery: string | undefined = '';
  let lastSearch = Promise.resolve();

  if (APPLE.test(navigator.platform)) get('kbd').textContent = '⌘K';

  async function load(query: string) {
    const data = query ? await request(query) : [];
    if (query !== lastQuery) return;
    results.value = data ?? [];
    if (!data) {
      // The same query can work the next time.
      lastQuery = undefined;
      message.value = 'The search does not work now. Try again later.';
    } else if (query) {
      const { length } = results.value;
      message.value = length === 1 ? '1 result' : `${length || 'No'} results`;
    } else {
      message.value = '';
    }
  }

  /** Resolves when the results of the text in the field are ready. */
  function search(): Promise<void> {
    clearTimeout(timer);
    const query = input.value.trim();
    if (query !== lastQuery) {
      lastQuery = query;
      lastSearch = load(query);
    }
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
    const query = input.value;
    await search();
    if (!dialog.open || input.value !== query) return;
    flush();
    queryAll('.results a')[0]?.click();
  });
  on(dialog, 'keydown', (event) => {
    // The menu also listens to this key.
    if (event.key === 'Escape') event.stopPropagation();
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
