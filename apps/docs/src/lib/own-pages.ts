/** The examples that need the full window. Each one runs on its own page, and not in the documentation. */

interface OwnPage {
  title: string;
  description: string;
  path: string;
  /** The name of its folder in `examples/`. */
  example: string;
  /** The section of the documentation that explains the example. */
  docs: { title: string; path: string };
  /** The documentation has the text about the example, so a search engine does not show this page. */
  isHidden: true;
}

export const OWN_PAGES: OwnPage[] = [
  {
    title: 'Page header',
    description:
      'A header that becomes small after a scroll, and moves its links in a narrow window.',
    path: '/examples/page-header',
    example: 'page-header',
    docs: { title: 'readOnEvent()', path: '/api/setup/read-on-event#example' },
    isHidden: true,
  },
  {
    title: 'Reading page',
    description: 'A line that shows how much you read, and links that mark the sections.',
    path: '/examples/reading-page',
    example: 'reading-page',
    docs: { title: 'onVisible()', path: '/api/setup/on-visible#set-the-distance' },
    isHidden: true,
  },
];

/** The page that lists them. */
export const OWN_PAGES_INDEX = {
  title: 'Full-window examples',
  description: 'These examples need the full window, so each one has its own page.',
  path: '/examples',
};

const PAGE_BY_EXAMPLE = new Map(OWN_PAGES.map((page) => [page.example, page]));

export const ownPageOf = (example: string) => PAGE_BY_EXAMPLE.get(example);

/** The list in the form that the search reads. An own page has `noindex`, so it is not a result. */
export const OWN_PAGES_FOR_SEARCH = [
  {
    ...OWN_PAGES_INDEX,
    headings: [],
    text: [OWN_PAGES_INDEX, ...OWN_PAGES].map(({ description }) => description).join(' '),
  },
];
