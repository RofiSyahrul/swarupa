import { nameOf } from './name.ts';
import { effect } from './signals.ts';
import type { Fn } from './types.ts';

/** In these attributes, a missing or empty value does not mean "false" or "true". */
const NEEDS_TEXT = /^(aria-.*|draggable|spellcheck|contenteditable)$/i;

/**
 * Keep the text of `element` equal to the result of `fn`. Returns a function that stops it. Throws an
 * error if the element has child elements, because new text deletes them.
 */
export function bindText(element: Element, fn: () => string | number): Fn {
  if (element.childElementCount > 0) {
    throw new Error(`bindText() cannot change ${nameOf(element)}, because it has child elements`);
  }
  return effect(() => {
    const next = String(fn());
    if (element.textContent !== next) element.textContent = next;
  });
}

/**
 * Keep an attribute equal to the result of `fn`. `null` and `false` remove it, and `true` sets it
 * empty. In an ARIA attribute, `draggable`, `spellcheck` and `contenteditable`, a boolean is the text
 * "true" or "false". Returns a function that stops it.
 */
export function bindAttr(
  element: Element,
  name: string,
  fn: () => string | number | boolean | null,
): Fn {
  return effect(() => {
    let value = fn();
    if (typeof value === 'boolean' && NEEDS_TEXT.test(name)) value = String(value);
    if (value === false || value === null) {
      element.removeAttribute(name);
      return;
    }
    const next = value === true ? '' : String(value);
    if (element.getAttribute(name) !== next) element.setAttribute(name, next);
  });
}

/** Add the class when the result of `fn` is true, and remove it when not. Returns a function that stops it. */
export function bindClass(element: Element, name: string, fn: () => boolean): Fn {
  return effect(() => {
    element.classList.toggle(name, fn());
  });
}

/** Keep a style, or a CSS variable, equal to the result of `fn`. Returns a function that stops it. */
export function bindStyle(
  element: Element & ElementCSSInlineStyle,
  name: string,
  fn: () => string | number,
): Fn {
  // A browser can round a number, so the later runs do not compare with the page.
  let last = element.style.getPropertyValue(name);
  return effect(() => {
    const next = String(fn());
    if (next === last) return;
    last = next;
    element.style.setProperty(name, next);
  });
}
