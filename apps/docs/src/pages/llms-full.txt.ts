import type { APIRoute } from 'astro';
import { llmsFullTxt } from '../features/docs/llms.ts';
import { readTextPages } from '../features/docs/text-pages.ts';

export const GET: APIRoute = async ({ site, url }) =>
  new Response(llmsFullTxt(await readTextPages(site ?? url), site ?? url));
