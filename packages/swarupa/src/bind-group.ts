import { connect } from './bind-input.ts';
import { type Signal, untracked } from './signals.ts';
import type { Fn } from './types.ts';

/** An input has only `checked`, and an option has only `selected`. */
type Item = HTMLInputElement & HTMLOptionElement;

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
  // Not with `:checked`, because happy-dom does not find an option with it.
  const property = element instanceof HTMLSelectElement ? 'selected' : 'checked';
  const readItems = () => [
    ...element.querySelectorAll<Item>(isList ? '[type=checkbox],option' : '[type=radio]'),
  ];
  const group = {
    get value() {
      const values = readItems()
        .filter((item) => item[property])
        .map((item) => item.value);
      return isList ? values : `${values}`;
    },
    set value(next: string | string[]) {
      for (const item of readItems()) item[property] = [next].flat().includes(item.value);
    },
  };
  return connect(element, group, 'value', signal as Signal<string | string[]>);
}
