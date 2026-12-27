import type { APIRoute } from 'astro';

// A preview has the same file. A crawler that cannot open a page does not see its `noindex`.
export const GET: APIRoute = ({ site, url }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site ?? url)}\n`);
