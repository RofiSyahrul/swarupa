import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { readSearchPages } from './search-pages.ts';

const root = mkdtempSync(join(tmpdir(), 'search-pages-'));
after(() => rmSync(root, { recursive: true }));

function write(file: string, text: string) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

test('the search has the text of each page, with the code of its examples', () => {
  write('examples/save-button/save-button.ts', "define('save-button', setup);\n");
  write(
    'docs/site/api/setup/define.md',
    '---\norder: 10\n---\n\n# `define()`\n\nRegisters it.\n\n## Example\n\n[Save](../../../../examples/save-button/)\n',
  );
  write('docs/site/start/first.md', '---\norder: 10\n---\n\n# First\n\nStart here.\n');
  assert.deepEqual(readSearchPages(root), [
    {
      path: '/start/first',
      title: 'First',
      description: 'Start here.',
      headings: [],
      text: 'Start here.',
    },
    {
      path: '/api/setup/define',
      title: 'define()',
      description: 'Registers it.',
      headings: ['Example'],
      text: "Registers it. Example Save define('save-button', setup);",
    },
  ]);
});

test('a page without its order is an error with the name of the file', () => {
  write('docs/site/start/second.md', '# Second\n\nText.\n');
  assert.throws(() => readSearchPages(root), /start\/second\.md/);
});
