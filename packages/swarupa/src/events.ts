import { onCleanup } from './scope.ts';
import type { EventOf, Fn } from './types.ts';

/** Listen to `target` until the current scope goes away. Returns a function that removes the listener. */
export function on<Target extends EventTarget, Type extends string>(
  target: Target,
  type: Type,
  handler: (event: EventOf<Target, Type>) => void,
  options?: AddEventListenerOptions,
): Fn {
  target.addEventListener(type, handler as EventListener, options);
  const cleanup = () => target.removeEventListener(type, handler as EventListener, options);
  onCleanup(cleanup);
  return cleanup;
}

/**
 * Listen on `root` for events in the elements that match `selector`, also in elements that come later.
 * `handler` gets the event and the nearest match. Returns a function that removes the listener.
 */
export function delegate<Type extends string>(
  root: Document | HTMLElement,
  type: Type,
  selector: string,
  handler: (event: EventOf<HTMLElement, Type>, match: HTMLElement) => void,
): Fn {
  return on(root as HTMLElement, type, (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const match = target.closest<HTMLElement>(selector);
    if (match && root.contains(match)) {
      handler(event, match);
    }
  });
}
