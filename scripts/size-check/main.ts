/**
 * Check the size of the full browser code of `swarupa`: one bundle, minified, with gzip.
 * Usage: node scripts/size-check/main.ts
 */
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'rolldown';
import { checkSize } from './rules.ts';

const { output } = await build({
  input: join(import.meta.dirname, '..', '..', 'packages', 'swarupa', 'src', 'index.ts'),
  output: { format: 'esm', minify: true },
  transform: { target: 'es2022' },
  write: false,
});
const { ok, message } = checkSize(gzipSync(output[0].code).length);
if (ok) {
  console.log(`✓ ${message}`);
} else {
  console.error(message);
  process.exitCode = 1;
}
