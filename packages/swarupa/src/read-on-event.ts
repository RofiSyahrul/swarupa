import { on } from './events.ts';
import { type ReadonlySignal, readOnly, signal, untracked } from './signals.ts';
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
  // The caller can be an effect, which must not follow the signals of `fn`.
  const current = signal(untracked(() => fn()));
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
