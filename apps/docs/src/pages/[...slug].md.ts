import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { readTextPages } from '../features/docs/text-pages.ts';

export async function getStaticPaths() {
  return (await getCollection('docs')).map(({ id }) => ({ params: { slug: id } }));
}

export const GET: APIRoute = async ({ params, site, url }) => {
  const page = (await readTextPages(site ?? url)).find(({ id }) => id === params.slug);
  if (!page) throw new Error(`${params.slug}.md is not in the collection`);
  return new Response(page.markdown, { headers: { 'content-type': 'text/markdown' } });
};
