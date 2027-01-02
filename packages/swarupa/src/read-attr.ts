import { onCleanup } from './scope.ts';
import { type ReadonlySignal, readOnly, signal } from './signals.ts';

/**
 * A read-only signal with the text of an attribute, or null without the attribute. After a change
 * of the attribute, it changes in the next microtask. flush() does not include this change.
 */
export function readAttr(element: Element, name: string): ReadonlySignal<string | null> {
  const read = () => element.getAttribute(name);
  const current = signal(read());
  const observer = new MutationObserver(() => {
    current.value = read();
  });
  // Without `attributeFilter`: HTML ignores the case of a name, but the filter does not.
  observer.observe(element, { attributes: true });
  onCleanup(() => observer.disconnect());
  return readOnly(current);
}
