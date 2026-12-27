/** The index pages of the documentation. The browser does not need them, so they are not in the shared file. */
import { sectionOf } from './sections.shared.ts';

export const SECTION_PAGES = [
  {
    title: 'Guide',
    description: 'Learn Swarupa step by step, from the first component to how it works inside.',
    path: '/guide',
  },
  {
    title: 'API',
    description:
      'All functions of Swarupa in four groups. Each one has its own page with an example.',
    path: '/api',
  },
];

/** The group of a folder, with the id of its heading. `api/shared-values` is "Shared values". */
export function groupOf(folder: string) {
  const id = folder.slice(folder.lastIndexOf('/') + 1);
  const words = id.replaceAll('-', ' ');
  return { id, name: words.charAt(0).toUpperCase() + words.slice(1) };
}

const foldersOf = (path: string) => sectionOf(path)?.folders ?? [];

/** The address of a folder opens its group on the index page. */
export const REDIRECTS = Object.fromEntries(
  SECTION_PAGES.flatMap(({ path }) =>
    foldersOf(path)
      .filter((folder) => `/${folder}` !== path)
      .map((folder) => [`/${folder}`, `${path}#${groupOf(folder).id}`]),
  ),
);

/** The index pages in the form that the search reads. A search for a function finds only its own page. */
export const SECTION_PAGES_FOR_SEARCH = SECTION_PAGES.map((page) => ({
  ...page,
  headings: foldersOf(page.path).map((folder) => groupOf(folder).name),
  text: page.description,
}));
