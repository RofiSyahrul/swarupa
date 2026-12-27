import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { readDocPages } from '#lib/doc-pages.ts';
import { llmsTxt } from '../features/docs/llms.ts';

export const GET: APIRoute = async ({ site, url }) =>
  new Response(llmsTxt(readDocPages(await getCollection('docs')), site ?? url));
