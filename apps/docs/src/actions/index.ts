import { defineAction } from 'astro:actions';
import { getCollection } from 'astro:content';
import { z } from 'astro/zod';
import { type DocPage, readDocPages } from '#lib/doc-pages.ts';
import { searchPages } from '#shell/search/search.ts';

const examples = import.meta.glob<string>('@examples/*/*.{html,ts,css}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** The text does not change after the build, so each Worker reads it one time. */
let pages: Promise<DocPage[]> | undefined;

export const server = {
  search: defineAction({
    input: z.object({ query: z.string().max(100) }),
    handler: async ({ query }) => {
      pages ??= getCollection('docs').then((entries) => readDocPages(entries, examples));
      return searchPages(await pages, query);
    },
  }),
};
