/** The Markdown of all pages. Only the build of Astro can load it. */
import { getCollection } from 'astro:content';
import { readDocPages } from '#lib/doc-pages.ts';
import { RESULT_FILES } from './benchmark-results/result-files.ts';
import { markdownOf } from './plain-markdown.ts';

const sources = import.meta.glob<string>('@examples/*/*.{html,ts,css}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export async function readTextPages(site: URL) {
  const entries = await getCollection('docs');
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  return readDocPages(entries).map(({ id, path }) => ({
    id,
    path,
    markdown: markdownOf(
      { id, body: entryById.get(id)?.body },
      { site, sources, results: RESULT_FILES },
    ),
  }));
}
