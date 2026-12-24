import { on } from './events.ts';
import { nextTask } from './next-task.ts';
import { createScope, onCleanup } from './scope.ts';
import { signal as createSignal, effect, type Signal, untracked } from './signals.ts';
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

  /** The number of reads. The effect follows it, because another effect can undo a read. */
  const reads = createSignal(0);

  // Not tracked, because an effect can send the event.
  const read = () =>
    untracked(() => {
      signal.value = element[property];
      // A setter can give a different value. The cursor moves if the input shows it immediately.
      last = signal.value;
      reads.value++;
    });

  const onReset = (event: Event) => {
    if (event.target !== element.form) return;
    const before = untracked(() => signal.value);
    // The browser resets the input after the event and its microtasks.
    nextTask(() => {
      if (stopped || event.defaultPrevented) return;
      // The signal wins if code changed it after the event.
      if (Object.is(signal.value, before)) read();
      write();
    });
  };

  scope.run(() => {
    effect(() => {
      reads.value;
      const next = signal.value;
      if (Object.is(next, last)) return;
      last = next;
      write();
    });
    on(element, 'input', read);
    on(element, 'change', write);
    // On the root, because the component can move to another form without a new setup.
    on(element.getRootNode(), 'reset', onReset, { capture: true });
    onCleanup(() => {
      stopped = true;
    });

    if (element instanceof HTMLSelectElement) {
      // The browser selects another option when the options change, and sends no event.
      const observer = new MutationObserver(write);
      observer.observe(element, { childList: true, subtree: true });
      onCleanup(() => observer.disconnect());
    }
  });
  onCleanup(scope.dispose);
  return scope.dispose;
}
