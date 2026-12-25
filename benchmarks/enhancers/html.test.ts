import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { counts, makeRows } from './data.ts';
import { loadHtml, html as shared } from './html.ts';
import type { Html } from './library.ts';
import { findLibraries } from './run.ts';

const TAG = /<([\w-]+)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*>/g;
const CLASS = / class="[^"]*"/;
const LINE_BREAK = /\s*\n\s*/g;
const COMMENT = /<!--.*?-->/gs;
const SHADOW_ROOT = '<template shadowroot';
const TEMPLATE_TAG = /<\/?template[^>]*>/g;
const ROW_TEMPLATE = /<template>.*?<\/template>/s;
const EXCEPTION = /^\| `([\w-]+)` \|/gm;

/** Only the server package of Lit writes shadow roots, and its HTML has no other template. */
const withoutShadowRoots = (html: string) =>
  html.includes(SHADOW_ROOT) ? html.replace(TEMPLATE_TAG, '') : html;

/** Each library adds its own attributes, but keeps the elements, the classes and the text. */
const structureOf = (html: string) =>
  withoutShadowRoots(html)
    .replace(COMMENT, '')
    .replace(TAG, (_, name, attributes) => `<${name}${CLASS.exec(attributes)?.[0] ?? ''}>`)
    .replace(LINE_BREAK, '');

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
  lit: {
    rows: (rows) =>
      shared
        .rows(rows)
        .replace(ROW_TEMPLATE, '')
        .replace(TAG, (tag, name) => (name === 'li' ? '<li><list-row class="row">' : tag))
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
  test(`the HTML of ${name} is the shared HTML, without its attributes and shadow roots`, async () => {
    const html = await loadHtml(folder);
    const expected = { ...shared, ...exceptions[name] };
    assert.equal(structureOf(html.counters(counts)), structureOf(expected.counters(counts)));
    assert.equal(structureOf(html.rows(rows)), structureOf(expected.rows(rows)));
  });
}

test('the method names each library with different HTML', () => {
  const readme = readFileSync(join(import.meta.dirname, 'README.md'), 'utf8');
  const named = Array.from(readme.matchAll(EXCEPTION), ([, name]) => name);
  assert.deepEqual(named, Object.keys(exceptions));
});
