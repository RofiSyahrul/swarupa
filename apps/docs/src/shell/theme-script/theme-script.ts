import { minifySync, transformSync } from 'rolldown/utils';

const FILE = 'theme-script.client.ts';

/** Astro bundles and minifies modules only. This function does it for a classic script. */
export function minifyScript(source: string): string {
  const transformed = transformSync(FILE, source);
  const minified = minifySync(FILE, transformed.code);
  const [error] = [...transformed.errors, ...minified.errors];
  if (error) throw error;
  return minified.code;
}
