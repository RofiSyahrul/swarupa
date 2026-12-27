/** The Markdown of all pages. Only the build of Astro can load it. */
import { getCollection } from 'astro:content';
import { loadDocPages } from '#lib/load-doc-pages.ts';
import { RESULT_FILES } from './benchmark-results/result-files.ts';
import { markdownOf } from './plain-markdown.ts';
import { EXAMPLE_FILES } from './running-example/example-files.ts';

export async function readTextPages(site: URL) {
  const entries = await getCollection('docs');
  const bodies = new Map(entries.map(({ id, body }) => [id, body]));
  const context = { site, sources: EXAMPLE_FILES, results: RESULT_FILES };
  const pages = await loadDocPages();
  return pages.map(({ id, path }) => ({
    id,
    path,
    markdown: markdownOf({ id, body: bodies.get(id) }, context),
  }));
}
