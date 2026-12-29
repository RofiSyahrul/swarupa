import { inThisScope, onCleanup } from './scope.ts';
import { type ReadonlySignal, readOnly, signal } from './signals.ts';
import type { Fn } from './types.ts';

interface VisibleOptions {
  /**
   * Makes the window larger or smaller for this call, as `rootMargin` of an `IntersectionObserver`
   * does. With `'0px 0px -40px 0px'`, an element comes into view 40 pixels above the bottom.
   */
  margin?: string;
}

type Watcher = (isInView: boolean) => void;

interface View {
  observer: IntersectionObserver;
  watchers: WeakMap<Element, Set<Watcher>>;
}

/** One observer for each margin, so that the browser reports elements that move together in one call. */
const views = new Map<string, View>();

function makeView(rootMargin: string): View {
  const watchers: View['watchers'] = new WeakMap();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        const fns = watchers.get(target);
        // A copy, because a function can add a new one for the same element.
        for (const run of [...(fns ?? [])]) {
          // A function before this one can cancel it.
          if (!fns?.has(run)) continue;
          try {
            run(isIntersecting);
          } catch (error) {
            reportError(error);
          }
        }
      }
    },
    // Without a threshold, one visible pixel is sufficient. An element taller than the screen can never
    // reach a ratio such as 0.15, so it would stay invisible.
    { rootMargin },
  );
  const view = { observer, watchers };
  views.set(rootMargin, view);
  return view;
}

const hasObserver = () => typeof IntersectionObserver !== 'undefined';

/** Call `watcher` with the first answer of the browser, and after each change. */
function watch(element: Element, watcher: Watcher, margin = '0px'): Fn {
  const { observer, watchers } = views.get(margin) ?? makeView(margin);
  const fns = watchers.get(element) ?? new Set();
  watchers.set(element, fns.add(watcher));
  // The browser gives a first answer only for a new observation. Another call can have one already.
  observer.unobserve(element);
  observer.observe(element);
  const cancel = () => {
    if (fns.delete(watcher) && fns.size === 0) {
      watchers.delete(element);
      observer.unobserve(element);
    }
  };
  onCleanup(cancel);
  return cancel;
}

/**
 * Run `fn` one time in the current scope, when `element` comes into view. `margin` says how far.
 * Returns a function that cancels it.
 */
export function onVisible(element: Element, fn: Fn, options?: VisibleOptions): Fn {
  if (!hasObserver()) {
    fn();
    return () => {};
  }
  const run = inThisScope(fn);
  const cancel = watch(
    element,
    (isInView) => {
      if (!isInView) return;
      cancel();
      run();
    },
    options?.margin,
  );
  return cancel;
}

/**
 * A read-only signal that is true while `element` is in view. It is false before the first answer of
 * the browser, and always true in a browser without `IntersectionObserver`.
 */
export function readVisible(element: Element, options?: VisibleOptions): ReadonlySignal<boolean> {
  const current = signal(!hasObserver());
  if (hasObserver()) {
    watch(
      element,
      (isInView) => {
        current.value = isInView;
      },
      options?.margin,
    );
  }
  return readOnly(current);
}
