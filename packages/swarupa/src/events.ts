import { onCleanup } from './scope.ts';
import type { EventOf, Fn, Match } from './types.ts';

/**
 * Listen to one event of `target`, or to a list of events, until the current scope goes away. Returns
 * a function that removes the listeners.
 */
export function on<Target extends EventTarget, Type extends string>(
  target: Target,
  type: Type | readonly Type[],
  handler: (event: EventOf<Target, Type>) => void,
  options?: AddEventListenerOptions,
): Fn {
  // Each call has its own listener. The browser adds the same function only one time.
  const listener = (event: Event) => handler(event as EventOf<Target, Type>);
  // One type needs no list. A list needs a copy, because the caller can change it later.
  const types = typeof type === 'string' ? type : [...type];
  for (const name of [types].flat() as Type[]) target.addEventListener(name, listener, options);
  const cleanup = () => {
    for (const name of [types].flat() as Type[])
      target.removeEventListener(name, listener, options);
  };
  onCleanup(cleanup);
  return cleanup;
}

/**
 * Listen on `root` for events in the elements that match `selector`, also in elements that come later.
 * `handler` gets the event and the nearest match. With `capture`, it also gets an event that does not
 * bubble. Returns a function that removes the listeners.
 */
export function delegate<Type extends string, Selector extends string>(
  root: Document | (Element & GlobalEventHandlers),
  type: Type | readonly Type[],
  selector: Selector,
  handler: (event: EventOf<HTMLElement, Type>, match: Match<Selector>) => void,
  // With `once`, an event without a match would remove the listener.
  options?: AddEventListenerOptions & { once?: never },
): Fn {
  return on(
    root as Element & GlobalEventHandlers,
    type,
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const match = target.closest<Match<Selector>>(selector);
      if (match && root.contains(match)) {
        handler(event, match);
      }
    },
    options,
  );
}
