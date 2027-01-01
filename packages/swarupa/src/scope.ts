import type { Fn } from './types.ts';

/** Undoes work. An object needs less memory than a function of its own. */
export type Cleanup = Fn | { dispose(): void };

/** Has work to undo: a scope, an effect or a computed value. */
export interface Owner {
  /** The first cleanup makes the list. */
  cleanups?: Cleanup[] | undefined;
}

export let currentOwner: Owner | null = null;

/**
 * What the current code does. These are numbers without a name, because V8 reads a constant from
 * another file slowly.
 * - 0: code that flush() can interrupt.
 * - 1: work, and flush() is an error.
 * - 2: work of an effect or a computed value, which follows what it reads. It is the current owner.
 */
export let mode = 0;

/** The caller must give the old values back. */
export function setCurrent(owner: Owner | null, nextMode: number) {
  currentOwner = owner;
  mode = nextMode;
}

/** Call `fn` with `owner` as the current one. `nextMode` is its mode. */
export function runWith<T>(owner: Owner | null, fn: () => T, nextMode = 1): T {
  const outerOwner = currentOwner;
  const outerMode = mode;
  setCurrent(owner, nextMode);
  try {
    return fn();
  } finally {
    setCurrent(outerOwner, outerMode);
  }
}

/**
 * Run all the cleanups of `owner`, the last one first. If reportError() throws, the caller gets the
 * first error at the end.
 */
export function undoWork({ cleanups }: Owner) {
  // Not with runWith(), which needs a new function for each call.
  const outerMode = mode;
  mode = 1;
  let failure: { error: unknown } | undefined;
  while (cleanups?.length) {
    try {
      try {
        const cleanup = cleanups.pop() as Cleanup;
        if (typeof cleanup === 'function') cleanup();
        else cleanup.dispose();
      } catch (error) {
        reportError(error);
      }
    } catch (error) {
      failure ??= { error };
    }
  }
  mode = outerMode;
  if (failure) throw failure.error;
}

/** A class, so that all scopes share the methods. */
export class Scope implements Owner {
  cleanups: Cleanup[] | undefined = undefined;

  /** Run `fn` with this scope as the current one. */
  run(fn: Fn) {
    runWith(this, fn);
  }

  /** Run the setup `fn` with this scope. After an error, report it and run all the cleanups. */
  setUp(fn: Fn) {
    try {
      this.run(fn);
    } catch (error) {
      // As the last cleanup, so that undoWork() reports it first and then runs the others.
      addCleanup(() => {
        throw error;
      }, this);
      this.dispose();
    }
  }

  /** Run all the cleanups, the last one first. */
  dispose() {
    undoWork(this);
  }
}

export const createScope = (): Scope => new Scope();

/** Not in the caller, because the function would keep all variables of the caller in memory. */
export const stopOf =
  (scope: Scope): Fn =>
  () =>
    scope.dispose();

/** As onCleanup(), but also for an object, and for a different owner. */
export function addCleanup(cleanup: Cleanup, owner = currentOwner) {
  if (!owner) return;
  owner.cleanups ??= [];
  owner.cleanups.push(cleanup);
}

/** Run `fn` when the current scope goes away. Outside a scope it does nothing. */
export function onCleanup(fn: Fn): void {
  addCleanup(fn);
}

/**
 * An AbortSignal that aborts when the current scope goes away, or before the current effect or
 * computed value runs again. Each call makes a new one. Outside a scope it throws an error.
 */
export function getAbortSignal(): AbortSignal {
  if (!currentOwner) throw new Error('getAbortSignal() needs a scope');
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  return controller.signal;
}

/** Make a function that runs `fn` later, in the scope that is current now. `fn` can call flush(). */
export function inThisScope(fn: Fn): Fn {
  const owner = currentOwner;
  // An effect can call it in its run. Another owner can be a scope, and a scope has no links.
  return () => runWith(owner, fn, owner === currentOwner ? mode : mode && 1);
}
