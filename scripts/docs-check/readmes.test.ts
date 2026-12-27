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
const PATHS = ['LICENSE', 'docs/a b.md', 'docs/site/api/signals/signal.md'];
const showExample = (markup: string, script: string) =>
  `Text.\n\n\`\`\`html\n${markup}\`\`\`\n\n\`\`\`ts\n${script}\`\`\`\n`;

const messages = (file: string, markdown: string, example?: string) =>
  checkReadmes(new Map([[file, markdown]]), {
    exists: (path) => PATHS.includes(path),
    examples: EXAMPLE,
    sitePaths: ['/', '/guide'],
    shown: new Map(example ? [[file, example]] : []),
  }).map((problem) => `${problem.file}: ${problem.message}`);

test('a link to the site needs a page', () => {
  const correct = ['', '/', '/guide', '/guide#lists', '/api/signals/signal'];
  for (const path of correct) {
    assert.deepEqual(messages('README.md', `[Page](${SITE}${path})`), []);
  }
  for (const path of ['/guides', '/guide/', '/api/signals/signal.md']) {
    assert.deepEqual(messages('README.md', `[Page](${SITE}${path})`), [
      `README.md: link to an address that is not a page of the site: ${path}`,
    ]);
  }
});

test('a link to a file on GitHub needs the file', () => {
  const correct = ['blob/main/LICENSE#mit', 'raw/main/LICENSE?raw=true', 'blob/main/docs/a%20b.md'];
  for (const path of correct) {
    assert.deepEqual(messages(PACKAGE, `[File](${REPO}/${path})`), []);
  }
  for (const kind of ['blob', 'raw', 'tree']) {
    assert.deepEqual(messages(PACKAGE, `[Notice](${REPO}/${kind}/main/NOTICE/)`), [
      `${PACKAGE}: link to a missing file: NOTICE`,
    ]);
  }
});

test('other addresses have no check', () => {
  const links = `[Issues](${REPO}/issues) [Old](${REPO}/blob/abc123/NOTICE) [Lit](https://lit.dev)`;
  assert.deepEqual(messages(PACKAGE, links), []);
});

test('a relative address does not work on npm', () => {
  const texts = {
    '../../LICENSE': '[License](../../LICENSE)',
    '/LICENSE': '[License](/LICENSE)',
    'README.md': '[This file](README.md)',
    '../LICENSE': '[License][license]\n\n[license]: ../LICENSE',
    'logo.svg': '<img alt="Logo" src="logo.svg">',
  };
  for (const [url, markdown] of Object.entries(texts)) {
    assert.deepEqual(messages(PACKAGE, markdown), [
      `${PACKAGE}: a relative link does not work on npm: ${url}`,
    ]);
    assert.deepEqual(messages('README.md', markdown), []);
  }
  assert.deepEqual(messages(PACKAGE, '[Speed](#speed)'), []);
});

test('a README shows the code of its example', () => {
  assert.deepEqual(messages(PACKAGE, showExample(MARKUP, SCRIPT), 'save-button'), []);
  assert.deepEqual(
    messages(PACKAGE, showExample(MARKUP, SCRIPT.replace('define(', 'on(')), 'save-button'),
    [`${PACKAGE}: must show the code of examples/save-button/save-button.ts`],
  );
  assert.deepEqual(messages(PACKAGE, 'Text.', 'save-button'), [
    `${PACKAGE}: must show the code of examples/save-button/index.html`,
    `${PACKAGE}: must show the code of examples/save-button/save-button.ts`,
  ]);
});

test('the example of a README must exist', () => {
  const [message] = messages(PACKAGE, '```\n```\n', 'old-button');
  assert.equal(message, `${PACKAGE}: shows a missing example: examples/old-button/index.html`);
});
