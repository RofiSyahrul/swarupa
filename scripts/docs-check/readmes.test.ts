import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkReadmes } from './readmes.ts';

const SITE = 'https://swarupa.sr0f.workers.dev';
const REPO = 'https://github.com/RofiSyahrul/swarupa';
const PACKAGE = 'packages/swarupa/README.md';

const MARKUP = '<save-button>\n  <button type="button">Save</button>\n</save-button>\n';
const SCRIPT = "import { define } from 'swarupa';\n\ndefine('save-button', () => {});\n";
const EXAMPLE = new Map([
  [
    'examples/save-button/index.html',
    `<link rel="stylesheet" href="./save-button.css" />\n<script type="module" src="./save-button.ts"></script>\n\n${MARKUP}`,
  ],
  ['examples/save-button/save-button.ts', SCRIPT],
]);
const PATHS = ['LICENSE', 'examples/save-button', 'docs/site/api/signals/signal.md'];
const showExample = (markup: string, script: string) =>
  `[Example](${REPO}/tree/main/examples/save-button)\n\n\`\`\`html\n${markup}\`\`\`\n\n\`\`\`ts\n${script}\`\`\`\n`;

const messages = (file: string, markdown: string) =>
  checkReadmes(new Map([[file, markdown]]), {
    exists: (path) => PATHS.includes(path),
    examples: EXAMPLE,
    sitePaths: ['/', '/guide'],
  }).map((problem) => `${problem.file}: ${problem.message}`);

test('a link to the site needs a page', () => {
  const correct = ['', '/', '/guide', '/guide#lists', '/api/signals/signal'];
  for (const path of correct) {
    assert.deepEqual(messages('README.md', `[Page](${SITE}${path})`), []);
  }
  for (const path of ['/guides', '/guide/', '/api/signals/signal.md']) {
    assert.deepEqual(messages('README.md', `[Page](${SITE}${path})`), [
      `README.md: link to a missing page of the site: ${path}`,
    ]);
  }
});

test('a link to a file on GitHub needs the file', () => {
  assert.deepEqual(messages(PACKAGE, `[License](${REPO}/blob/main/LICENSE#mit)`), []);
  assert.deepEqual(messages(PACKAGE, `[Example](${REPO}/tree/main/examples/save-button/)`), [
    ...messages(PACKAGE, `[Example](${REPO}/tree/main/examples/save-button)`),
  ]);
  assert.deepEqual(messages(PACKAGE, `[Notice](${REPO}/blob/main/NOTICE)`), [
    `${PACKAGE}: link to a missing file: NOTICE`,
  ]);
});

test('other addresses have no check', () => {
  const links = `[Issues](${REPO}/issues) [Old](${REPO}/blob/abc123/NOTICE) [Lit](https://lit.dev)`;
  assert.deepEqual(messages(PACKAGE, links), []);
});

test('a relative link does not work on npm', () => {
  assert.deepEqual(messages(PACKAGE, '[License](../../LICENSE)'), [
    `${PACKAGE}: a relative link does not work on npm: LICENSE`,
  ]);
  assert.deepEqual(messages('README.md', '[License](LICENSE)'), []);
  assert.deepEqual(messages(PACKAGE, '[Speed](#speed)'), []);
});

test('the code in a README is the code of its example', () => {
  for (const file of ['README.md', PACKAGE]) {
    assert.deepEqual(messages(file, showExample(MARKUP, SCRIPT)), []);
    assert.deepEqual(messages(file, showExample(MARKUP, SCRIPT.replace('define(', 'on('))), [
      `${file}: must show the code of examples/save-button/save-button.ts`,
    ]);
    assert.deepEqual(messages(file, showExample('<save-button></save-button>\n', SCRIPT)), [
      `${file}: must show the code of examples/save-button/index.html`,
    ]);
  }
});

test('a relative link to an example also needs its code', () => {
  assert.deepEqual(messages('README.md', '[Example](examples/save-button/)'), [
    'README.md: must show the code of examples/save-button/index.html',
    'README.md: must show the code of examples/save-button/save-button.ts',
  ]);
});

test('other Markdown files can link to an example without its code', () => {
  assert.deepEqual(messages('docs/adr/0001-a.md', '[Example](../../examples/save-button/)'), []);
});
