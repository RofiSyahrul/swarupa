/** Read JSON that the build put in a <script type="application/json" data-json="<name>"> inside `root`. */
export function readJson<T>(root: ParentNode, name: string): T {
  const element = root.querySelector(`script[type="application/json"][data-json="${name}"]`);
  if (!element?.textContent) throw new Error(`Missing embedded JSON "${name}"`);
  try {
    return JSON.parse(element.textContent) as T;
  } catch (cause) {
    throw new Error(`The embedded JSON "${name}" is not correct`, { cause });
  }
}
