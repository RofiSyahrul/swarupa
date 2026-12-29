import { on } from './events.ts';
import { type ReadonlySignal, readOnly, signal } from './signals.ts';
import type { EventOf } from './types.ts';

/**
 * A read-only signal with the result of `fn`, which runs now and on each event of `target`. `type` is
 * one event or a list of events. `fn` gets the event, or undefined for the first value.
 */
export function readOnEvent<Target extends EventTarget, Type extends string, T>(
  target: Target,
  type: Type | readonly Type[],
  fn: (event?: EventOf<Target, Type>) => T,
  options?: AddEventListenerOptions,
): ReadonlySignal<T> {
  const current = signal(fn());
  on(
    target,
    type,
    (event) => {
      current.value = fn(event);
    },
    options,
  );
  return readOnly(current);
}
