import { nameOf } from './name.ts';

const nameOfRoot = (root: ParentNode) => (root instanceof Element ? nameOf(root) : root.nodeName);

/** The data of the JSON that the build put in a <script type="application/json" data-json="<name>"> inside `root`. */
export function getJson<T>(root: ParentNode, name: string): T {
  // Not a selector with `CSS.escape()`: Firefox and WebKit then miss a name with half of a surrogate pair.
  const element = [...root.querySelectorAll('script[type="application/json"]')].find(
    (script) => script.getAttribute('data-json') === name,
  );
  if (!element?.textContent) {
    throw new Error(
      `${nameOfRoot(root)} has no <script type="application/json" data-json="${name}"> with text`,
    );
  }
  try {
    return JSON.parse(element.textContent) as T;
  } catch (cause) {
    throw new Error(`The embedded JSON "${name}" in ${nameOfRoot(root)} is not correct`, { cause });
  }
}
