import { onCleanup } from './scope.ts';
import { computed, signal } from './signals.ts';

/**
 * A read-only signal with the text of an attribute, or null without the attribute. After a change
 * of the attribute, it changes in the next microtask. flush() does not include this change.
 */
export function fromAttr(element: Element, name: string): { readonly value: string | null } {
  const current = signal(element.getAttribute(name));
  const observer = new MutationObserver(() => {
    current.value = element.getAttribute(name);
  });
  // Without `attributeFilter`: HTML ignores the case of a name, but the filter does not.
  observer.observe(element, { attributes: true });
  onCleanup(() => observer.disconnect());
  // A computed value is read-only.
  return computed(() => current.value);
}
