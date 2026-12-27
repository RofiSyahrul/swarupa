import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { readDocPages } from '#lib/doc-pages.ts';
import { sitePages } from '../site-pages.ts';

export const GET: APIRoute = async ({ site, url }) => {
  const pages = sitePages(readDocPages(await getCollection('docs')));
  const text = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages
      .filter(({ isHidden }) => !isHidden)
      .map(({ path }) => `  <url><loc>${new URL(path, site ?? url)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
  return new Response(text, { headers: { 'content-type': 'application/xml' } });
};
