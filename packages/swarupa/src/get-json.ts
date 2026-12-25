import { nameOf } from './name.ts';

/** The data of the JSON that the build put in a <script type="application/json" data-json="<name>"> inside `root`. */
export function getJson<T>(root: ParentNode, name: string): T {
  const element = root.querySelector(`script[type="application/json"][data-json="${name}"]`);
  if (!element?.textContent) {
    const rootName = root instanceof Element ? nameOf(root) : root.nodeName;
    throw new Error(
      `${rootName} has no <script type="application/json" data-json="${name}"> with text`,
    );
  }
  try {
    return JSON.parse(element.textContent) as T;
  } catch (cause) {
    throw new Error(`The embedded JSON "${name}" is not correct`, { cause });
  }
}
