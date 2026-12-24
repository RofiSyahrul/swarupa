import { on } from './events.ts';
import { createScope, onCleanup } from './scope.ts';
import { effect, type Signal } from './signals.ts';
import type { Fn } from './types.ts';

type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type FieldProperty = 'value' | 'valueAsNumber' | 'checked';

/**
 * Keep a property of an input equal to `signal`, in both directions. The signal wins at the start.
 * Returns a function that stops it.
 */
export function bind<Field extends FormField, Name extends keyof Field & FieldProperty>(
  element: Field,
  property: Name,
  signal: Signal<Field[Name]>,
): Fn {
  const scope = createScope();
  let stopped = false;
  /** The last value that the input or the signal got from the other one. */
  let last = element[property];

  const write = () => {
    if (!Object.is(element[property], last)) element[property] = last;
  };

  const read = () => {
    signal.value = element[property];
    // A setter can give a different value. The cursor moves if the input shows it immediately.
    last = signal.value;
  };

  const onReset = (event: Event) => {
    if (event.target !== element.form) return;
    // The browser resets the input after the event and its microtasks.
    setTimeout(() => {
      if (stopped || event.defaultPrevented) return;
      read();
      write();
    });
  };

  scope.run(() => {
    effect(() => {
      const next = signal.value;
      if (Object.is(next, last)) return;
      last = next;
      write();
    });
    on(element, 'input', read);
    on(element, 'change', write);
    // On the root, because the component can move to another form without a new setup.
    on(element.getRootNode(), 'reset', onReset, { capture: true });
    // The browser selects another option when the options change, and sends no event.
    const observer = new MutationObserver(write);
    observer.observe(element, { childList: true, subtree: true });
    onCleanup(() => {
      stopped = true;
      observer.disconnect();
    });
  });
  onCleanup(scope.dispose);
  return scope.dispose;
}
