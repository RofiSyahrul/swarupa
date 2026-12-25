import { getCollection } from 'astro:content';
import { join } from 'node:path';
import type { APIRoute } from 'astro';
import { readDocPages } from '#lib/doc-pages.ts';
import { type PageInfo, socialSlug } from '#shell/page-shell/page-shell.ts';
import { createSocialImages } from '#shell/social-image/social-image.ts';
import { CITIES_PAGE } from '../../features/landing/cities-page/cities-page.ts';
import { LANDING } from '../../features/landing/landing-page/landing-page.ts';
import { NOT_FOUND } from '../../features/not-found/not-found-page/not-found-page.ts';

// Astro runs the build in the folder of the app.
const draw = createSocialImages(join(process.cwd(), '../../docs'));

export async function getStaticPaths() {
  const pages: PageInfo[] = [
    { ...LANDING, title: 'The HTML keeps its form.' },
    CITIES_PAGE,
    NOT_FOUND,
    ...readDocPages(await getCollection('docs')),
  ];
  return pages.map((page) => ({ params: { slug: socialSlug(page.path) }, props: { page } }));
}

export const GET: APIRoute<{ page: PageInfo }> = async ({ props }) =>
  new Response(new Uint8Array(await draw(props.page)), {
    headers: { 'content-type': 'image/png' },
  });
