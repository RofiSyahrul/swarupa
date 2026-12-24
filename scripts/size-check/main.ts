/**
 * Check the size of the full browser code of `swarupa`: one bundle, minified, with gzip.
 * With `--base`, compare it with the code of `main` in another folder. The output is a Markdown table.
 * Usage: node scripts/size-check/main.ts [--base <folder>]
 */
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { build } from 'rolldown';
import { checkSize, compareSizes } from './rules.ts';

async function measure(folder: string): Promise<number> {
  const { output } = await build({
    input: join(folder, 'packages', 'swarupa', 'src', 'index.ts'),
    output: { format: 'esm', minify: true },
    transform: { target: 'es2022' },
    write: false,
  });
  return gzipSync(output[0].code).length;
}

const { base } = parseArgs({ options: { base: { type: 'string' } } }).values;
if (base === '') {
  throw new Error('--base needs a folder');
}
const current = await measure(join(import.meta.dirname, '..', '..'));
if (base === undefined) {
  const { ok, message } = checkSize(current);
  if (ok) {
    console.log(`✓ ${message}`);
  } else {
    console.error(message);
    process.exitCode = 1;
  }
} else {
  console.log(compareSizes({ base: await measure(resolve(base)), current }));
}
