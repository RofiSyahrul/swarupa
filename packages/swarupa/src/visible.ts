import { inThisScope, onCleanup } from './scope.ts';
import type { Fn } from './types.ts';

let observer: IntersectionObserver | undefined;
const waiting = new WeakMap<Element, Set<Fn>>();

function stopObserving(element: Element) {
  waiting.delete(element);
  observer?.unobserve(element);
}

/**
 * Run `fn` one time in the current scope, when `element` comes into view. Returns a function that
 * cancels it.
 */
export function onVisible(element: Element, fn: Fn): Fn {
  if (typeof IntersectionObserver === 'undefined') {
    fn();
    return () => {};
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        const fns = waiting.get(target) ?? [];
        stopObserving(target);
        for (const run of fns) {
          try {
            run();
          } catch (error) {
            reportError(error);
          }
        }
      }
    },
    // One visible pixel is sufficient. An element taller than the screen can never reach a ratio
    // such as 0.15, so it would stay invisible.
    { threshold: 0, rootMargin: '0px 0px -40px 0px' },
  );
  // Each call has its own function, so a cancel does not remove the same `fn` of another call.
  const run = inThisScope(fn);
  const fns = waiting.get(element) ?? new Set();
  waiting.set(element, fns.add(run));
  observer.observe(element);
  const cancel = () => {
    if (fns.delete(run) && fns.size === 0 && waiting.get(element) === fns) stopObserving(element);
  };
  onCleanup(cancel);
  return cancel;
}
