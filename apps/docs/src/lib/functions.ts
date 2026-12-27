import type { DocPage } from './doc-pages.ts';

export interface FunctionGroup {
  names: string[];
  text: string;
  /** The page for the names that have no API page. */
  path?: string;
}

/** Add the address of its page to each function. The API page comes before the page of the group. */
export function linkFunctions(
  groups: FunctionGroup[],
  pages: readonly Pick<DocPage, 'title' | 'path'>[],
) {
  const pathByTitle = new Map(pages.map(({ title, path }) => [title, path]));
  return groups.map(({ names, text, path }) => ({
    functions: names.map((name) => {
      const address = pathByTitle.get(name) ?? path;
      if (!address) throw new Error(`${name} has no page in the documentation`);
      return { name, path: address };
    }),
    text,
  }));
}
