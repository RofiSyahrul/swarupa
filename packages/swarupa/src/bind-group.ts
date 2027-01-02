import { connect } from './bind-input.ts';
import { type Signal, untracked } from './signals.ts';
import type { Fn } from './types.ts';

/** An input has only `checked`, and an option has only `selected`. */
type GroupInput = HTMLInputElement & HTMLOptionElement;

/**
 * Keep a group equal to `signal`, in both directions. The signal wins at the start. A text is the
 * value of the selected radio button, or empty. An array has the values of the selected checkboxes,
 * or of the options of a `<select multiple>`. Returns a function that stops it.
 */
export function bindGroup(element: HTMLFieldSetElement, signal: Signal<string>): Fn;
export function bindGroup(
  element: HTMLFieldSetElement | HTMLSelectElement,
  signal: Signal<string[]>,
): Fn;
export function bindGroup(
  element: HTMLFieldSetElement | HTMLSelectElement,
  signal: Signal<string> | Signal<string[]>,
): Fn {
  const isList = untracked(() => Array.isArray(signal.value));
  const isSelect = element.matches('select');
  const property = isSelect ? 'selected' : 'checked';
  // The events come from the select itself, and not from an option.
  const selector = isSelect ? 'select,option' : isList ? '[type=checkbox]' : '[type=radio]';
  const readInputs = () => [...element.querySelectorAll<GroupInput>(selector)];
  const group = {
    get value() {
      // Not with `:checked`, because happy-dom does not find an option with it.
      const values = readInputs()
        .filter((input) => input[property])
        .map((input) => input.value);
      return isList ? values : String(values);
    },
    set value(next: string | string[]) {
      const values = [next].flat();
      for (const input of readInputs()) input[property] = values.includes(input.value);
    },
  };
  return connect(element, group, 'value', signal as Signal<string | string[]>, selector);
}
