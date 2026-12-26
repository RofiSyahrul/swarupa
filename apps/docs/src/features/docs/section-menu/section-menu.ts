import type { DocPage } from '#lib/doc-pages.ts';
import { sectionOf } from '#lib/sections.shared.ts';

/** `api/shared-values` is "Shared values". */
function nameOf(folder: string): string {
  const words = folder.slice(folder.lastIndexOf('/') + 1).replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The groups of the section that the page at `current` is in. */
export function groupsOf(pages: Pick<DocPage, 'path' | 'folder' | 'title'>[], current: string) {
  const folders = sectionOf(current)?.folders ?? [];
  return folders
    .map((folder) => ({
      name: nameOf(folder),
      links: pages
        .filter((page) => page.folder === folder)
        .map(({ path, title }) => ({ path, title, isCurrent: path === current })),
    }))
    .filter(({ links }) => links.length > 0);
}
