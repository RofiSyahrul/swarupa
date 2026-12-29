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

type Answer = (isInView: boolean) => void;

interface View {
  observer: IntersectionObserver;
  /** The functions that wait for the answers about each element. */
  answers: WeakMap<Element, Set<Answer>>;
}

/** One observer for each margin, so that the browser reports elements that move together in one call. */
const views = new Map<string, View>();

function makeView(rootMargin: string): View {
  const answers: View['answers'] = new WeakMap();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        const fns = answers.get(target);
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
  const view = { observer, answers };
  views.set(rootMargin, view);
  return view;
}

const hasObserver = () => typeof IntersectionObserver !== 'undefined';

/** Call `answer` after the first answer of the browser, and after each change. It can call `cancel`. */
function observe(
  element: Element,
  answer: (isInView: boolean, cancel: Fn) => void,
  margin = '0px',
): Fn {
  const { observer, answers } = views.get(margin) ?? makeView(margin);
  const fns = answers.get(element) ?? new Set();
  const run = (isInView: boolean) => answer(isInView, cancel);
  const cancel = () => {
    if (fns.delete(run) && fns.size === 0) {
      answers.delete(element);
      observer.unobserve(element);
    }
  };
  answers.set(element, fns.add(run));
  onCleanup(cancel);
  // The browser gives a first answer only for a new observation. Another call can have one already.
  observer.unobserve(element);
  observer.observe(element);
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
  return observe(
    element,
    (isInView, cancel) => {
      if (!isInView) return;
      cancel();
      run();
    },
    options?.margin,
  );
}

/**
 * A read-only signal that is true while `element` is in view. It is false before the first answer of
 * the browser, and always true in a browser without `IntersectionObserver`.
 */
export function readVisible(element: Element, options?: VisibleOptions): ReadonlySignal<boolean> {
  const current = signal(!hasObserver());
  if (hasObserver()) {
    observe(
      element,
      (isInView) => {
        current.value = isInView;
      },
      options?.margin,
    );
  }
  return readOnly(current);
}
