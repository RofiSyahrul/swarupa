import { on } from './events.ts';
import { type Signal, signal } from './signals.ts';

interface StorageOption {
  /** Returns the storage, such as `sessionStorage`. The default is `localStorage`. */
  storage?: () => Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

interface ParseOption<T> extends StorageOption {
  /** Makes the value from the saved JSON. After an error, the value is null. */
  parse: (saved: unknown) => T;
}

/**
 * A signal that the browser saves with the name `key`. It has the saved text, or the result of
 * `parse`. Without a saved value it is null, and a write of null removes the saved value. It follows
 * the changes of the other tabs and pages until the current scope goes away.
 */
export function savedSignal(
  key: string,
  options?: StorageOption & { parse?: undefined },
): Signal<string | null>;
export function savedSignal<T>(key: string, options: ParseOption<T>): Signal<T | null>;
export function savedSignal<T>(
  key: string,
  { parse, storage = () => localStorage }: Partial<ParseOption<T>> = {},
): Signal<T | string | null> {
  /** The last text in the storage that this signal knows. It is not the value that the storage refused. */
  let saved: string | null = null;
  const current = signal<T | string | null>(null);
  const read = () => {
    try {
      const text = storage().getItem(key);
      if (text !== saved) {
        saved = text;
        // For an error in the next line.
        current.value = null;
        current.value = parse && text !== null ? parse(JSON.parse(text)) : text;
      }
    } catch {
      // Without the storage, the signal keeps its value.
    }
  };
  read();
  // After the Back button, Firefox and Safari can show the old page again. They send no event `storage`
  // for the changes of a later page.
  on(window, ['storage', 'pageshow'], read);
  return {
    get value() {
      return current.value;
    },
    set value(next) {
      // Before the change, because a value that JSON cannot contain throws an error.
      const text = parse ? JSON.stringify(next) : (next as string);
      current.value = next;
      try {
        if (next === null) storage().removeItem(key);
        else storage().setItem(key, text);
        saved = storage().getItem(key);
      } catch {
        // The browser can block the storage, or it is full. The value then lasts until the saved text changes.
      }
    },
  };
}
