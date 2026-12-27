import type { APIRoute } from 'astro';
import { findUsers } from '#features/examples/users.ts';

export const prerender = false;

/** Without this wait, a reader cannot see that a new search stops the old one. */
const WAIT = 1000;

export const GET: APIRoute = async ({ url }) => {
  await new Promise((resolve) => setTimeout(resolve, WAIT));
  return Response.json(findUsers(url.searchParams.get('name') ?? ''));
};
