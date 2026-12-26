import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { DEMOS_FOR_SEARCH } from '#lib/demos.ts';
import { SEARCH_PAGES } from '#lib/search-pages.ts';
import { searchPages } from '#shell/search/search.ts';

export const server = {
  search: defineAction({
    input: z.object({ query: z.string().max(100) }),
    handler: ({ query }) => searchPages([...SEARCH_PAGES, ...DEMOS_FOR_SEARCH], query),
  }),
};
