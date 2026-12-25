import { defineAction } from 'astro:actions';
import { getCollection } from 'astro:content';
import { z } from 'astro/zod';
import { readDocPages } from '#lib/doc-pages.ts';
import { searchPages } from '#shell/search/search.ts';

export const server = {
  search: defineAction({
    input: z.object({ query: z.string().max(100) }),
    handler: async ({ query }) => searchPages(readDocPages(await getCollection('docs')), query),
  }),
};
