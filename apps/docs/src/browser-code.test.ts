import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

/** The build removes an import of only types. */
const TYPE_IMPORT = /^import type [^;]+;$/gm;
const IMPORT = /\b(?:from|import)\s*\(?\s*'([^']+)'/g;
const SCRIPT = /<script(?!-|[^>]*is:inline)[^>]*>([\s\S]*?)<\/script>/g;
/** `astro:actions` calls the server. The others are Swarupa and the files of the site. */
const PERMITTED = /^(?:swarupa|astro:actions|\.{1,2}\/|#(?:shell|components|lib)\/)/;

/** The one script that is not a component. It must run before the first paint. */
const THEME_SCRIPT = join('shell', 'theme-script', 'theme-script.client.ts');

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8');
const filesOf = (pattern: string) => globSync(pattern, { cwd: import.meta.dirname });

test('each script of the site is a Swarupa component without another library', () => {
  const scripts = filesOf('**/*.client.ts').filter((file) => file !== THEME_SCRIPT);
  assert.ok(scripts.length >= 5);
  for (const file of scripts) {
    const code = read(file);
    assert.match(code, /^define\('[a-z]+-[a-z-]+', /m, file);
    assert.doesNotMatch(code, /addEventListener/, file);
    const others = [...code.replace(TYPE_IMPORT, '').matchAll(IMPORT)].filter(
      ([, name = '']) => !PERMITTED.test(name),
    );
    assert.deepEqual(
      others.map(([line]) => line),
      [],
      file,
    );
  }
});

test('the markup has no other script, except the one that applies the theme', () => {
  for (const file of filesOf('**/*.astro')) {
    const markup = read(file);
    for (const [, code = ''] of markup.matchAll(SCRIPT)) {
      assert.match(code.trim(), /^import '\.\/[a-z-]+\.client\.ts';$/, file);
    }
    const inline = markup.match(/<script[^>]*is:inline[^>]*>/g) ?? [];
    assert.ok(
      inline.every((tag) => tag.includes('src="/theme.js"')),
      file,
    );
  }
  // No tool minifies a script there.
  assert.deepEqual(filesOf('../public/**/*.js'), []);
  assert.doesNotMatch(read(THEME_SCRIPT), IMPORT);
});
