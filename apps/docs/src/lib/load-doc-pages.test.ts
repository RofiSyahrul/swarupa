import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const SRC = join(import.meta.dirname, '..');
const READ = /\breadDocPages\b/;

// Node cannot load `astro:content`, so this test reads the code.
test('only the shared list and the search file read the pages from their Markdown', () => {
  const files = globSync('**/*.{ts,astro}', { cwd: SRC })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => !file.endsWith('.test.ts') && file !== 'lib/doc-pages.ts')
    .filter((file) => READ.test(readFileSync(join(SRC, file), 'utf8')))
    .sort();
  assert.deepEqual(
    files,
    ['lib/load-doc-pages.ts', 'shell/search/search-file.ts'],
    `A route gets the pages from loadDocPages(). These files use readDocPages(): ${files.join(', ')}`,
  );
});
