import type { Fn } from './types.ts';

/** Has work to undo: a scope, an effect or a computed value. */
export interface Owner {
  /** The functions that undo the work. The first onCleanup() makes the list. */
  cleanups?: Fn[] | undefined;
}

export interface Scope {
  /** Run `fn` with this scope as the current one. */
  run(fn: Fn): void;
  /** Run all the cleanups, the last one first. */
  dispose(): void;
}

let currentOwner: Owner | null = null;

/** Call `fn` with `owner` as the current one. */
export function runWith<T>(owner: Owner | null, fn: () => T): T {
  const outerOwner = currentOwner;
  currentOwner = owner;
  try {
    return fn();
  } finally {
    currentOwner = outerOwner;
  }
}

/** Run all the cleanups of `owner`, the last one first. */
export function undoWork({ cleanups }: Owner) {
  while (cleanups?.length) {
    try {
      cleanups.pop()?.();
    } catch (error) {
      reportError(error);
    }
  }
}

export function createScope(): Scope {
  const owner: Owner = {};
  return {
    run: (fn) => runWith(owner, fn),
    dispose: () => undoWork(owner),
  };
}

/** Run `fn` when the current scope goes away. Outside a scope it does nothing. */
export function onCleanup(fn: Fn): void {
  if (!currentOwner) return;
  currentOwner.cleanups ??= [];
  currentOwner.cleanups.push(fn);
}

/** Make a function that runs `fn` later, in the scope that is current now. */
export function inThisScope(fn: Fn): Fn {
  const owner = currentOwner;
  return () => runWith(owner, fn);
}
