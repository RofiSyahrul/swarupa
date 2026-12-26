import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { searchPages } from '#shell/search/search.ts';
import pages from '../../.astro/search-pages.json';

export const server = {
  search: defineAction({
    input: z.object({ query: z.string().max(100) }),
    handler: ({ query }) => searchPages(pages, query),
  }),
};
