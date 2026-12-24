/** Represents a `${…}` in a template literal. A name that touches it is not complete. */
export const DYNAMIC = '\0';

const QUOTED = /"[^"]*"|'[^']*'/g;
const ATTRIBUTE = /\[\s*([\w\0:-]+)[^\]]*\]/g;
/** The arguments of these are not selectors. */
const PSEUDO_WITH_TEXT = /:(?:nth-[\w-]+|lang|dir)\([^)]*\)/g;
const PSEUDO = /::?[\w-]+/g;
const NAME = /([.#]?)([\w-]*\0[\w\0-]*|-*[a-zA-Z_][\w-]*)/g;
/** `.md\:flex` has the words `md` and `flex` in the markup. The first one is sufficient. */
const ESCAPED = /(?:\\.[\w-]*)+/g;

/** The names in a selector: `<p>`, `.now`, `#goal`, `[href]`. Leaves out a dynamic name. */
export function namesInSelector(selector: string): string[] {
  const bare = selector.replace(QUOTED, '').replace(ESCAPED, '');
  const attributes = [...bare.matchAll(ATTRIBUTE)].map(([, name]) => `[${name}]`);
  const rest = bare.replace(ATTRIBUTE, '').replace(PSEUDO_WITH_TEXT, '').replace(PSEUDO, '');
  const others = [...rest.matchAll(NAME)].map(([, kind, name]) =>
    kind ? `${kind}${name}` : `<${name}>`,
  );
  return [...others, ...attributes].filter((name) => !name.includes(DYNAMIC));
}
