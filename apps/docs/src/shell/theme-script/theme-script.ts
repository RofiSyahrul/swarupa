import { minifySync, transformSync } from 'rolldown/utils';

/** Astro bundles and minifies modules only. This function does it for a classic script. An error has the name `file`. */
export function minifyScript(file: string, source: string): string {
  const transformed = transformSync(file, source);
  const minified = minifySync(file, transformed.code);
  const [error] = [...transformed.errors, ...minified.errors];
  if (error) throw error;
  return minified.code;
}
