/** Cloudflare applies `_headers` only to static files, so the pages from the Worker get the headers here. */
import { SITE_PREVIEW } from 'astro:env/server';
import { defineMiddleware } from 'astro:middleware';
import { responseHeaders } from '#lib/headers.ts';

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  // The development server puts the styles inline, and the policy does not permit them.
  if (import.meta.env.DEV) return response;
  for (const [name, value] of Object.entries(responseHeaders({ isPreview: SITE_PREVIEW }))) {
    response.headers.set(name, value);
  }
  return response;
});
