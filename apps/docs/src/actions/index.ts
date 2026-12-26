import { defineAction } from 'astro:actions';
import { env } from 'cloudflare:workers';
import { z } from 'astro/zod';
import type { DocPage } from '#lib/doc-pages.ts';
import { searchPages } from '#shell/search/search.ts';

async function loadPages(origin: URL): Promise<DocPage[]> {
  const response = await env.ASSETS.fetch(new URL('/search-pages.json', origin));
  if (!response.ok) throw new Error(`search-pages.json has the status ${response.status}`);
  return response.json();
}

/** The text does not change after the build, so each Worker reads it one time. */
let pages: DocPage[] | undefined;

export const server = {
  search: defineAction({
    input: z.object({ query: z.string().max(100) }),
    handler: async ({ query }, { url }) => {
      pages ??= await loadPages(url);
      return searchPages(pages, query);
    },
  }),
};
