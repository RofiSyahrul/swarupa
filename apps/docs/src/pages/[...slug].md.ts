import type { APIRoute } from 'astro';
import { readTextPages } from '../features/docs/text-pages.ts';

export async function getStaticPaths() {
  const pages = await readTextPages(new URL(import.meta.env.SITE));
  return pages.map(({ id, markdown }) => ({ params: { slug: id }, props: { markdown } }));
}

export const GET: APIRoute<{ markdown: string }> = ({ props }) =>
  new Response(props.markdown, { headers: { 'content-type': 'text/markdown' } });
