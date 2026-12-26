import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { readDocPages } from '#lib/doc-pages.ts';

const examples = import.meta.glob<string>('@examples/*/*.{html,ts,css}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** The pages for the search. The build makes this file, so the Worker does not read Markdown. */
export const GET: APIRoute = async () =>
  Response.json(readDocPages(await getCollection('docs'), examples));
