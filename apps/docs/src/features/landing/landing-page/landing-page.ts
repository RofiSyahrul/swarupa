import type { DocPage } from '#lib/doc-pages.ts';
import { CITIES } from '../city-filter/cities.ts';

export const LANDING = {
  title: 'Swarupa: a tiny UI framework for HTML that the server renders',
  description:
    'Your server renders the page. Swarupa adds only the behavior, in under 5 KB, everything included.',
  path: '/',
  headline: 'The HTML keeps its form.',
};

/** The markup of the example without its classes. */
export const EXAMPLE_HTML = `<city-filter>
  <form action="/cities">
    <label for="city">City</label>
    <input id="city" name="city">
    <button>Search</button>
  </form>
  <ul>
    <li>${CITIES[0]}</li>
    <li>${CITIES[1]}</li>
    <!-- … -->
  </ul>
</city-filter>`;

export const FUNCTIONS = [
  { names: ['define()'], text: 'Register a component and its setup' },
  {
    names: ['get()', 'query()', 'queryAll()'],
    text: 'Find elements. The setup gets these functions.',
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

/** Add the address of its API page to each function that has one. */
export const linkFunctions = (groups: typeof FUNCTIONS, pages: Pick<DocPage, 'title' | 'path'>[]) =>
  groups.map(({ names, text }) => ({
    functions: names.map((name) => ({
      name,
      path: pages.find(({ title }) => title === name)?.path,
    })),
    text,
  }));
