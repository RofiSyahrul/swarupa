/** The main menu. The folders are the groups of the section menu, in this sequence. */
export const SECTIONS = [
  { name: 'Guide', path: '/start/getting-started', folders: ['start', 'guide', 'more'] },
  {
    name: 'API',
    path: '/api/setup/define',
    folders: ['api/setup', 'api/signals', 'api/page', 'api/shared-values'],
  },
  { name: 'Demos', path: '/demos', folders: ['demos', 'demos/form'] },
];

export const folderOf = (id: string) => id.slice(0, id.lastIndexOf('/'));

/** The entry of the main menu for an address, or undefined for a page outside the documentation. */
export const sectionOf = (path: string) =>
  SECTIONS.find(
    (section) => section.path === path || section.folders.includes(folderOf(path.slice(1))),
  );
