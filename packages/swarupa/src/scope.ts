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

/** Code runs that flush() cannot interrupt. */
let working = false;

export const isWorking = (): boolean => working;

/** Call `fn`. A call of flush() in it is an error. */
export function runAsWork<T>(fn: () => T): T {
  const wasWorking = working;
  working = true;
  try {
    return fn();
  } finally {
    working = wasWorking;
  }
}

/** Call `fn` with `owner` as the current one. `isWork` says if a call of flush() in it is an error. */
export function runWith<T>(owner: Owner | null, fn: () => T, isWork = true): T {
  // Not with runAsWork(): each call here makes long chains of computed values less deep.
  const outerOwner = currentOwner;
  const wasWorking = working;
  currentOwner = owner;
  working ||= isWork;
  try {
    return fn();
  } finally {
    currentOwner = outerOwner;
    working = wasWorking;
  }
}

/** Run all the cleanups of `owner`, the last one first. */
export function undoWork({ cleanups }: Owner) {
  // Not with runAsWork(), which needs a new function for each call.
  const wasWorking = working;
  working = true;
  try {
    while (cleanups?.length) {
      try {
        cleanups.pop()?.();
      } catch (error) {
        reportError(error);
      }
    }
  } finally {
    working = wasWorking;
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

/** Make a function that runs `fn` later, in the scope that is current now. `fn` can call flush(). */
export function inThisScope(fn: Fn): Fn {
  const owner = currentOwner;
  return () => runWith(owner, fn, false);
}
