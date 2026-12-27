import { join } from 'node:path';
import type { APIRoute } from 'astro';
import { loadDocPages } from '#lib/load-doc-pages.ts';
import { type PageInfo, socialSlug } from '#shell/page-shell/page-shell.ts';
import { createSocialImages } from '#shell/social-image/social-image.ts';
import { sitePages } from '../../site-pages.ts';

// Astro runs the build in the folder of the app.
const draw = createSocialImages(join(process.cwd(), '../..'));

export async function getStaticPaths() {
  const pages = sitePages(await loadDocPages());
  return pages.map((page) => ({ params: { slug: socialSlug(page.path) }, props: { page } }));
}

export const GET: APIRoute<{ page: PageInfo }> = async ({ props }) =>
  new Response(new Uint8Array(await draw(props.page)), {
    headers: { 'content-type': 'image/png' },
  });
