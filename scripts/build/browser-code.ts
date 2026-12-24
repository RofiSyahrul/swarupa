import { join } from 'node:path';
import type { InputOptions, OutputOptions } from 'rolldown';

/** The settings of the minified file. The size check uses them too, so it measures what users get. */
export const browserCode = (packageFolder: string) =>
  ({
    input: { 'swarupa.min': join(packageFolder, 'src', 'index.ts') },
    transform: { target: 'es2022' },
    // The notes for a bundler are not useful here. A bundler uses `dist/index.js`.
    output: { format: 'esm', minify: true, comments: false },
  }) satisfies InputOptions & { output: OutputOptions };
