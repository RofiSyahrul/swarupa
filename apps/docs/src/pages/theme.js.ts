import type { APIRoute } from 'astro';
import source from '#shell/theme-script/theme-script.client.ts?raw';
import { minifyScript } from '#shell/theme-script/theme-script.ts';

export const GET: APIRoute = () =>
  new Response(minifyScript('theme-script.client.ts', source), {
    headers: { 'content-type': 'text/javascript' },
  });
