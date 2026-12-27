import type { APIRoute } from 'astro';
import { loadDocPages } from '#lib/load-doc-pages.ts';
import { llmsTxt } from '../features/docs/llms.ts';

export const GET: APIRoute = async ({ site, url }) =>
  new Response(llmsTxt(await loadDocPages(), site ?? url));
