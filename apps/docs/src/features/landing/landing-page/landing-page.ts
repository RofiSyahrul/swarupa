import type { DocPage } from '#lib/doc-pages.ts';

export const LANDING = {
  title: 'Swarupa: a tiny UI framework for HTML that the server renders',
  description:
    'Your server renders the page. Swarupa adds only the behavior, in under 5 KB, everything included.',
  path: '/',
  headline: 'The HTML keeps its form.',
};

interface FunctionGroup {
  names: string[];
  text: string;
  /** The page for the names that have no API page. */
  path?: string;
}

export const FUNCTIONS: FunctionGroup[] = [
  { names: ['define()'], text: 'Register a component and its setup' },
  {
    names: ['get()', 'query()', 'queryAll()'],
    text: 'Find elements. The setup gets these functions.',
    // They are parts of the setup context, and not exports, so they have no API page.
    path: '/guide/elements',
  },
  { names: ['on()', 'delegate()'], text: 'Listen to events' },
  { names: ['signal()', 'computed()', 'effect()'], text: 'Keep values, and follow them' },
  { names: ['bindText()', 'bindAttr()', 'bindStyle()'], text: 'Keep the page equal to signals' },
  { names: ['each()'], text: 'Keep the rows of a list equal to an array' },
  { names: ['bindInput()'], text: 'Connect a form input with a signal' },
  {
    names: ['shareWithChildren()', 'readFromParent()'],
    text: 'Share a value with nested components',
  },
];

/** Add the address of its page to each function. The API page comes before the page of the group. */
export const linkFunctions = (groups: FunctionGroup[], pages: Pick<DocPage, 'title' | 'path'>[]) =>
  groups.map(({ names, text, path }) => ({
    functions: names.map((name) => {
      const address = pages.find(({ title }) => title === name)?.path ?? path;
      if (!address) throw new Error(`${name} on the landing page has no page`);
      return { name, path: address };
    }),
    text,
  }));
