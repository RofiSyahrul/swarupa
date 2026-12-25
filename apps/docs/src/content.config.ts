import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: '../../docs/site' }),
  schema: z.strictObject({ order: z.number() }),
});

export const collections = { docs };
