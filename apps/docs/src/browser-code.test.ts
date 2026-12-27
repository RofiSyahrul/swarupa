import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

/** The build removes an import of only types. */
const TYPE_IMPORT = /^(?:import|export) type [^;=]+ from '[^']+';$/gm;
const IMPORT = /\b(?:from|import|import\.meta\.glob)\s*\(?[\s[]*'([^']+)'/g;
const SCRIPT = /<script(?!-|[^>]*is:inline)[^>]*>([\s\S]*?)<\/script>/g;
/** The address of a file of the site with this kind in its name. */
const siteFile = (kind: string) =>
  new RegExp(`^(?:\\.{1,2}|#(?:shell|components|lib))/.+\\.${kind}\\.ts$`);
const SHARED = siteFile('shared');
/** The files that use Swarupa or the DOM. Only a browser script can import them. */
const BROWSER = siteFile('browser');
/** The kinds of files that can import a browser file, and the tests. */
const IMPORTERS = /\.(?:client|browser|test)\.ts$/;
/** `astro:actions` calls the server. The scripts of the examples also run in the browser. */
const OTHERS = ['swarupa', 'astro:actions', '@examples/*/*.ts'];

/** The one script that is not a component. It must run before the first paint. */
const THEME_SCRIPT = join('shell', 'theme-script', 'theme-script.client.ts');

/** A script tag loads one component: its own one, or an example that has no Astro component. */
const COMPONENT_IMPORT = /^import '(?:\.\/[a-z-]+\.client|swarupa-examples\/([a-z-]+)\/\1)\.ts';$/;

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8');
/** The files and packages that the code of a file loads. */
const importsOf = (file: string) =>
  [...read(file).replace(TYPE_IMPORT, '').matchAll(IMPORT)].map(([, name = '']) => name);
/** The imports that code for the browser cannot have. */
const forbiddenOf = (file: string) =>
  importsOf(file).filter(
    (name) => !(OTHERS.includes(name) || SHARED.test(name) || BROWSER.test(name)),
  );
const filesOf = (pattern: string) => globSync(pattern, { cwd: import.meta.dirname });
/** The site also runs the scripts of an example with an Astro component. */
const EXAMPLES = '../../../examples/*';

test('each script of the site is a Swarupa component without another library', () => {
  const scripts = [...filesOf('**/*.client.ts'), ...filesOf(`${EXAMPLES}/*.client.ts`)].filter(
    (file) => file !== THEME_SCRIPT,
  );
  assert.ok(scripts.length >= 5);
  for (const file of scripts) {
    const code = read(file);
    assert.match(code, /^define\('[a-z]+-[a-z-]+', /m, file);
    assert.doesNotMatch(code, /addEventListener/, file);
    assert.deepEqual(forbiddenOf(file), [], file);
  }
});

test('a browser file is not a component, and has the import limits of a script', () => {
  const files = [...filesOf('**/*.browser.ts'), ...filesOf(`${EXAMPLES}/*.browser.ts`)];
  assert.ok(files.length > 0);
  for (const file of files) {
    assert.doesNotMatch(read(file), /\bdefine\(|addEventListener/, file);
    assert.deepEqual(forbiddenOf(file), [], file);
  }
});

test('only a browser script imports a browser file', () => {
  const files = [
    '../astro.config.ts',
    ...filesOf('**/*.{ts,astro}'),
    ...filesOf(`${EXAMPLES}/*.{ts,astro}`),
  ];
  for (const file of files) {
    if (IMPORTERS.test(file)) continue;
    const names = importsOf(file).filter((name) => name.endsWith('.browser.ts'));
    assert.deepEqual(names, [], file);
  }
});

test('a shared file loads only other shared files', () => {
  const files = [...filesOf('**/*.shared.ts'), ...filesOf(`${EXAMPLES}/*.shared.ts`)];
  assert.ok(files.length > 0);
  for (const file of files) {
    const others = importsOf(file).filter((name) => !SHARED.test(name));
    assert.deepEqual(others, [], file);
  }
});

test('the markup has no other script, except the one that applies the theme', () => {
  for (const file of filesOf('**/*.astro')) {
    const markup = read(file);
    for (const [, code = ''] of markup.matchAll(SCRIPT)) {
      assert.match(code.trim(), COMPONENT_IMPORT, file);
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
