import { sectionOf } from '#lib/sections.shared.ts';

/** The value of `aria-current` for a link of the main menu, when the page at `path` is open. */
export function currentOf(link: string, path: string): 'page' | 'true' | undefined {
  if (link === path) return 'page';
  const section = sectionOf(path);
  return section && section === sectionOf(link) ? 'true' : undefined;
}
