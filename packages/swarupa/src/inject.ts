import { nameOf } from './name.ts';
import { enqueue } from './queue.ts';
import { onCleanup } from './scope.ts';
import { computed, signal } from './signals.ts';

declare const typeOfValue: unique symbol;

/** The symbol that names a shared value of the type `T`: `const theme: Token<string> = Symbol('theme')`. */
// biome-ignore lint/complexity/noBannedTypes: an interface cannot extend `symbol`.
export interface Token<T> extends Symbol {
  /** Only for TypeScript. No token has it. A function, so that two different types never match. */
  readonly [typeOfValue]?: (value: T) => T;
}

interface Shared<T = unknown> {
  readonly value: T;
}

/** The shared values of each element. The browser can free an element with its values. */
const provided = new WeakMap<Element, Map<unknown, Shared>>();
/** For each inject(): search the nearest parent again, if its host is in `changed`. */
const searches = new Set<(changed: Element) => void>();

/** Another parent can now be the nearest one for the hosts in `changed`. */
export function searchAgain(changed: Element) {
  for (const search of searches) {
    try {
      search(changed);
    } catch (error) {
      // An endless loop. The queue must not get this error, because it then repeats the batch.
      reportError(error);
    }
  }
}

/**
 * Share the result of `fn` with the components inside `host`, until the current scope goes away.
 * They get it with `inject()` and the same token.
 */
export function provide<T>(host: HTMLElement, token: Token<T>, fn: NoInfer<() => T>): void {
  const ofHost = provided.get(host) ?? new Map<unknown, Shared>();
  if (ofHost.has(token)) throw new Error(`${nameOf(host)} provides ${String(token)} two times`);
  provided.set(host, ofHost);
  ofHost.set(token, computed(fn));
  searchAgain(host);
  onCleanup(() => {
    ofHost.delete(token);
    // Later, and only if the host is still on the page. If not, the children also go away, and their
    // cleanups can use the value.
    enqueue({ host, start: () => searchAgain(host), stop() {} });
  });
}

/**
 * A read-only signal with the value that the nearest parent of `host` provides for `token`. It is
 * undefined until a parent provides one. A parent can start later than its children.
 */
export function inject<T>(host: HTMLElement, token: Token<T>): { readonly value: T | undefined } {
  const find = () => {
    for (let parent = host.parentElement; parent; parent = parent.parentElement) {
      const shared = provided.get(parent)?.get(token);
      if (shared) return shared as Shared<T>;
    }
    return undefined;
  };
  const nearest = signal(find());
  const search = (changed: Element) => {
    if (changed.contains(host)) nearest.value = find();
  };
  searches.add(search);
  onCleanup(() => searches.delete(search));
  return computed(() => nearest.value?.value);
}
