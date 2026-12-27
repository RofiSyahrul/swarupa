import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { DEMOS_FOR_SEARCH } from '#lib/demos.ts';
import { OWN_PAGES_FOR_SEARCH } from '#lib/own-pages.ts';
import { SEARCH_PAGES } from '#lib/search-pages.ts';
import { SECTION_PAGES_FOR_SEARCH } from '#lib/section-pages.ts';
import { searchPages } from '#shell/search/search.ts';

export const server = {
  search: defineAction({
    input: z.object({ query: z.string().max(100) }),
    handler: ({ query }) =>
      searchPages(
        [
          ...SEARCH_PAGES,
          ...SECTION_PAGES_FOR_SEARCH,
          ...DEMOS_FOR_SEARCH,
          ...OWN_PAGES_FOR_SEARCH,
        ],
        query,
      ),
  }),
};
