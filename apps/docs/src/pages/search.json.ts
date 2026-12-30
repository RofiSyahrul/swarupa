import type { APIRoute } from 'astro';
import { DEMOS_FOR_SEARCH } from '#lib/demos.ts';
import { OWN_PAGES_FOR_SEARCH } from '#lib/own-pages.ts';
import { SEARCH_PAGES } from '#lib/search-pages.ts';
import { SECTION_PAGES_FOR_SEARCH } from '#lib/section-pages.ts';
import { searchPages } from '#shell/search/search.ts';

export const prerender = false;

const PAGES = [
  ...SEARCH_PAGES,
  ...SECTION_PAGES_FOR_SEARCH,
  ...DEMOS_FOR_SEARCH,
  ...OWN_PAGES_FOR_SEARCH,
];
const MAX_LENGTH = 100;

export const GET: APIRoute = ({ url }) => {
  const query = url.searchParams.get('query') ?? '';
  if (query.length > MAX_LENGTH) return new Response(null, { status: 400 });
  return Response.json(searchPages(PAGES, query));
};
