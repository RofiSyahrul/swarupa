import { on } from './events.ts';
import { nextTask } from './next-task.ts';
import { createScope, onCleanup } from './scope.ts';
import { signal as createSignal, effect, type Signal, untracked } from './signals.ts';
import type { Fn } from './types.ts';

type FormField = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type FieldProperty = 'value' | 'valueAsNumber' | 'checked';

/**
 * Keep `source[property]` equal to `signal`, in both directions. `element` gets the events of the
 * user, and its form can be reset.
 */
export function connect<Source, Name extends keyof Source>(
  element: FormField | HTMLFieldSetElement,
  source: Source,
  property: Name,
  signal: Signal<Source[Name]>,
): Fn {
  const scope = createScope();
  let stopped = false;
  /** The last value that the input or the signal got from the other one. */
  let last: Source[Name];

  const write = () => {
    if (!Object.is(source[property], last)) source[property] = last;
  };

  const update = () => {
    const next = signal.value;
    if (Object.is(next, last)) return;
    last = next;
    write();
  };

  /** The number of reads. The effect follows it, because another effect can undo a read. */
  const reads = createSignal(0);

  // Not tracked, because an effect can send the event.
  const read = () =>
    untracked(() => {
      signal.value = source[property];
      // A setter can give a different value. The cursor moves if the input shows it immediately.
      last = signal.value;
      reads.value++;
    });

  const onReset = (event: Event) => {
    if (event.target !== element.form) return;
    // The effect of an earlier change can still wait. It must not run after the reset.
    untracked(update);
    const before = last;
    // The browser resets the input after the event and its microtasks.
    nextTask(() => {
      if (stopped || event.defaultPrevented) return;
      // The signal wins if code changed it after the event.
      if (Object.is(signal.value, before)) read();
      write();
    });
  };

  // Before the work, because the first run of the effect can throw.
  onCleanup(scope.dispose);
  scope.run(() => {
    effect(() => {
      reads.value;
      update();
    });
    on(element, 'input', read);
    on(element, 'change', write);
    // On the root, because the component can move to another form without a new setup.
    on(element.getRootNode(), 'reset', onReset, { capture: true });
    onCleanup(() => {
      stopped = true;
    });

    // The browser selects another option when the options change, and sends no event. A late checkbox
    // does not know the signal. Not only for these elements, because a check costs too many bytes.
    const observer = new MutationObserver(write);
    observer.observe(element, { childList: true, subtree: true });
    onCleanup(() => observer.disconnect());
  });
  return scope.dispose;
}

/**
 * Keep a property of an input equal to `signal`, in both directions. The signal wins at the start.
 * Returns a function that stops it.
 */
export function bindInput<Field extends FormField, Name extends keyof Field & FieldProperty>(
  element: Field,
  property: Name,
  signal: Signal<Field[Name]>,
): Fn {
  return connect(element, element, property, signal);
}
