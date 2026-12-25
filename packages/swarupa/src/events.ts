import { onCleanup } from './scope.ts';
import type { EventOf, Fn, Match } from './types.ts';

/** Listen to `target` until the current scope goes away. Returns a function that removes the listener. */
export function on<Target extends EventTarget, Type extends string>(
  target: Target,
  type: Type,
  handler: (event: EventOf<Target, Type>) => void,
  options?: AddEventListenerOptions,
): Fn {
  // Each call has its own listener. The browser adds the same function only one time.
  const listener = (event: Event) => handler(event as EventOf<Target, Type>);
  target.addEventListener(type, listener, options);
  const cleanup = () => target.removeEventListener(type, listener, options);
  onCleanup(cleanup);
  return cleanup;
}

/**
 * Listen on `root` for events in the elements that match `selector`, also in elements that come later.
 * `handler` gets the event and the nearest match. Returns a function that removes the listener.
 */
export function delegate<Type extends string, Selector extends string>(
  root: Document | (Element & GlobalEventHandlers),
  type: Type,
  selector: Selector,
  handler: (event: EventOf<HTMLElement, Type>, match: Match<Selector>) => void,
): Fn {
  return on(root as Element & GlobalEventHandlers, type, (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const match = target.closest<Match<Selector>>(selector);
    if (match && root.contains(match)) {
      handler(event, match);
    }
  });
}
