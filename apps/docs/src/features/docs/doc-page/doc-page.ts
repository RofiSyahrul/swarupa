import type { DocPage } from '#lib/doc-pages.ts';
import { sectionOf } from '#lib/sections.shared.ts';

/** The pages before and after the page at `current`, in the same section. */
export function neighborsOf<Page extends Pick<DocPage, 'path'>>(pages: Page[], current: string) {
  const section = pages.filter(({ path }) => sectionOf(path) === sectionOf(current));
  const index = section.findIndex(({ path }) => path === current);
  return { previous: section[index - 1], next: section[index + 1] };
}
