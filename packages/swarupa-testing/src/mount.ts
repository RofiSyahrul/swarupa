import { flush } from 'swarupa';

const mounted = new Set<Element>();

/**
 * Put `html` at the end of the page, start its components and return its element. Throws an error if
 * the HTML does not have exactly one element at the top.
 */
export function mount<E extends HTMLElement = HTMLElement>(html: string): E {
  // A template also accepts an element that needs a special parent, such as <tr>.
  const template = document.createElement('template');
  template.innerHTML = html;
  const [element, ...others] = template.content.children;
  if (!element || others.length > 0) {
    const count = template.content.childElementCount;
    throw new Error(`mount() needs HTML with one element at the top, not ${count}`);
  }
  mounted.add(element);
  document.body.append(element);
  flush();
  return element as E;
}

/** Remove the elements of all `mount()` calls, and stop their components. */
export function cleanup(): void {
  for (const element of mounted) element.remove();
  mounted.clear();
  flush();
}
