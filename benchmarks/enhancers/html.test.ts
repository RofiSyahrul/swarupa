import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { counts, makeRows } from './data.ts';
import { loadHtml, html as shared } from './html.ts';
import type { Html } from './library.ts';
import { findLibraries } from './run.ts';

const TAG = /<([\w-]+)((?:\s+[^\s=>]+(?:="[^"]*")?)*)>/g;
const CLASS = / class="[^"]*"/;
const LINE_BREAK = /\s*\n\s*/g;
const COMMENT = /<!--.*?-->/gs;
const ANY_TAG = /<[^>]+>/g;
const ROW_TEMPLATE = /<template>.*?<\/template>/s;
const EXCEPTION = /^\| `([\w-]+)` \|/gm;

/** Each library adds its own attributes, but keeps the elements, the classes and the text. */
const structureOf = (html: string) =>
  html
    .replace(COMMENT, '')
    .replace(TAG, (_, name, attributes) => `<${name}${CLASS.exec(attributes)?.[0] ?? ''}>`)
    .replace(LINE_BREAK, '');

/** What a visitor reads. */
const textOf = (html: string) => structureOf(html).replace(ANY_TAG, '');

const rowsWithoutTemplate = (html: string) => html.replace(ROW_TEMPLATE, '');

/** How the design of a library changes the shared HTML. The README has the reasons. */
const exceptions: Record<string, Html> = {
  alpine: { rows: () => shared.rows([]) },
  catalyst: {
    rows: (rows) =>
      shared
        .rows(rows)
        .replace(TAG, (tag, name) => (name === 'li' ? `${tag}<list-row>` : tag))
        .replaceAll('</li>', '</list-row></li>'),
  },
  'petite-vue': {
    counters: (counts) => `<div>${shared.counters(counts)}</div>`,
    rows: () => shared.rows([]).replace('<template>', '').replace('</template>', ''),
  },
};

const libraries = findLibraries(join(import.meta.dirname, 'libraries'));
const rows = makeRows(0);

for (const [name, folder] of Object.entries(libraries)) {
  if (name === 'lit') continue;
  test(`the HTML of ${name} is the shared HTML, without its attributes`, async () => {
    const html = await loadHtml(folder);
    const expected = { ...shared, ...exceptions[name] };
    assert.equal(structureOf(html.counters(counts)), structureOf(expected.counters(counts)));
    assert.equal(structureOf(html.rows(rows)), structureOf(expected.rows(rows)));
  });
}

test('a visitor reads the same text in the HTML of lit, which has shadow roots', async () => {
  const html = await loadHtml(libraries.lit ?? '');
  assert.equal(textOf(html.counters(counts)), textOf(shared.counters(counts)));
  assert.equal(textOf(html.rows(rows)), textOf(rowsWithoutTemplate(shared.rows(rows))));
});

test('the method names each library with different HTML', () => {
  const readme = readFileSync(join(import.meta.dirname, 'README.md'), 'utf8');
  const named = Array.from(readme.matchAll(EXCEPTION), ([, name]) => name);
  assert.deepEqual(named, [...Object.keys(exceptions), 'lit'].sort());
});
