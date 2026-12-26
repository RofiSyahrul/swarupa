import { defineCollection } from 'astro:content';
import { resolve } from 'node:path';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { withSearchFile } from '#shell/search/search-file.ts';

const docs = defineCollection({
  // Astro runs in the folder of the app. Git ignores the folder `.astro/`.
  loader: withSearchFile(glob({ pattern: '**/*.md', base: '../../docs/site' }), {
    file: resolve('.astro/search-pages.json'),
    examples: resolve('../../examples'),
  }),
  schema: z.strictObject({ order: z.number() }),
});

export const collections = { docs };
