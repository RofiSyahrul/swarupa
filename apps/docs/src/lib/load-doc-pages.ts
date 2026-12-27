/** The list of documentation pages for all routes. Only Astro can load this file. */
import { getCollection } from 'astro:content';
import { type DocPage, readDocPages } from './doc-pages.ts';

let kept: Promise<readonly DocPage[]> | undefined;

const read = async () => readDocPages(await getCollection('docs'));

/** The pages in the sequence of the menu. */
export function loadDocPages(): Promise<readonly DocPage[]> {
  // In development, a changed Markdown file must show without a restart.
  if (import.meta.env.DEV) return read();
  kept ??= read();
  return kept;
}
