import type { DocPage } from '#lib/doc-pages.ts';
import { groupOf } from '#lib/section-pages.ts';
import { sectionOf } from '#lib/sections.shared.ts';

/** The groups of the section that the page at `current` is in, with their pages. */
export function groupsOf<Page extends Pick<DocPage, 'folder'>>(
  pages: readonly Page[],
  current: string,
) {
  const folders = sectionOf(current)?.folders ?? [];
  return folders
    .map((folder) => ({
      ...groupOf(folder),
      pages: pages.filter((page) => page.folder === folder),
    }))
    .filter((group) => group.pages.length > 0);
}
