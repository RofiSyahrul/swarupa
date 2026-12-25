import { nameOf } from './name.ts';
import { afterBatch, requestBatch } from './queue.ts';
import { createScope, onCleanup, undoWork } from './scope.ts';
import { computed, type ReadonlySignal, signal } from './signals.ts';
import type { Fn } from './types.ts';

declare const typeOfValue: unique symbol;

/** The symbol that names a shared value of the type `T`: `const theme: Token<string> = Symbol('theme')`. */
// biome-ignore lint/complexity/noBannedTypes: an interface cannot extend `symbol`.
export interface Token<T> extends Symbol {
  /** Only for TypeScript. No token has it. A function, so that two different types never match. */
  readonly [typeOfValue]?: (value: T) => T;
}

/** The shared values of each element. The browser can free an element with its values. */
const sharedValues = new WeakMap<Element, Map<unknown, ReadonlySignal<unknown>>>();

/** The functions that stop the values whose scope went away. */
const leaving: Fn[] = [];

/** Stop these values together, so that an error in one does not keep the others. */
const stopLeaving = () => {
  afterBatch.delete(stopLeaving);
  // undoWork() starts at the end and empties the list.
  undoWork({ cleanups: leaving.reverse() });
};

/**
 * Share the result of `fn` with the components at any depth inside `host`, until the current scope
 * goes away. They get it with `readFromParent()` and the same token.
 */
export function shareWithChildren<T>(
  host: HTMLElement,
  token: Token<T>,
  fn: NoInfer<() => T>,
): void {
  const ofHost = sharedValues.get(host) ?? new Map<unknown, ReadonlySignal<unknown>>();
  if (ofHost.has(token)) throw new Error(`${nameOf(host)} shares ${String(token)} two times`);
  sharedValues.set(host, ofHost);
  const scope = createScope();
  scope.run(() => ofHost.set(token, computed(fn)));
  requestBatch();
  onCleanup(() => {
    ofHost.delete(token);
    // Not now: the cleanups of the children can still use the value.
    leaving.push(scope.dispose);
    afterBatch.add(stopLeaving);
    requestBatch();
  });
}

/**
 * A read-only signal with the value that the nearest parent of `host`, at any depth, shares for
 * `token`. It is undefined until a parent shares one. A parent can start later than its children.
 */
export function readFromParent<T>(
  host: HTMLElement,
  token: Token<T>,
): ReadonlySignal<T | undefined> {
  const find = () => {
    for (let parent = host.parentElement; parent; parent = parent.parentElement) {
      const shared = sharedValues.get(parent)?.get(token);
      if (shared) return shared as ReadonlySignal<T>;
    }
    return undefined;
  };
  const nearest = signal(find());
  // A host that left the page keeps its last parent.
  const search = () => {
    if (host.isConnected) nearest.value = find();
  };
  afterBatch.add(search);
  onCleanup(() => afterBatch.delete(search));
  return computed(() => nearest.value?.value);
}
