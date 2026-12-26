import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readExample, splitExamples, stylesOf, tabAfter } from './running-example.ts';

const folder = '../../examples';
const sources = {
  [`${folder}/save-button/index.html`]: '<save-button></save-button>\n',
  [`${folder}/save-button/save-button.css`]: 'save-button {}\n',
  [`${folder}/save-button/save-button.ts`]: "define('save-button', setup);\n",
  [`${folder}/name-field/index.html`]: '<name-field></name-field>\n',
  [`${folder}/name-field/name-field.ts`]: "define('name-field', setup);\n",
  [`${folder}/no-script/index.html`]: '<no-script></no-script>\n',
};

test('the files of an example start with the script, and the CSS is optional', () => {
  assert.deepEqual(readExample('save-button', sources), {
    html: '<save-button></save-button>',
    files: [
      { name: 'save-button.ts', lang: 'ts', code: "define('save-button', setup);" },
      { name: 'index.html', lang: 'html', code: '<save-button></save-button>' },
      { name: 'save-button.css', lang: 'css', code: 'save-button {}' },
    ],
  });
  assert.deepEqual(
    readExample('name-field', sources).files.map(({ name }) => name),
    ['name-field.ts', 'index.html'],
  );
});

test('an example without its script or markup is an error with its name', () => {
  assert.throws(() => readExample('no-script', sources), /examples\/no-script\/no-script\.ts/);
  assert.throws(() => readExample('gone', sources), /examples\/gone\/gone\.ts/);
});

test('the HTML of a page has its parts before, between and after the examples', () => {
  const html =
    '<p>A</p>\n<doc-example data-name="save-button"><code>Save</code></doc-example>\n<h2>B</h2>' +
    '<doc-example data-name="name-field">Name</doc-example>';
  assert.deepEqual(splitExamples(html), [
    { html: '<p>A</p>\n' },
    { name: 'save-button', title: '<code>Save</code>' },
    { html: '\n<h2>B</h2>' },
    { name: 'name-field', title: 'Name' },
  ]);
  assert.deepEqual(splitExamples('<p>A</p>'), [{ html: '<p>A</p>' }]);
});

test('a page gets the CSS of its own examples only', () => {
  const sheets = {
    '../../examples/save-button/save-button.css': '/_astro/save-button.a1.css',
    '../../examples/name-field/name-field.css': '/_astro/name-field.b2.css',
  };
  const parts = [{ html: '<p>A</p>' }, { name: 'save-button', title: 'Save' }];
  assert.deepEqual(stylesOf(parts, sheets), ['/_astro/save-button.a1.css']);
  assert.deepEqual(stylesOf([{ html: '<p>A</p>' }], sheets), []);
});

test('the arrow keys, Home and End select a tab, and other keys do not', () => {
  assert.equal(tabAfter('ArrowRight', 0, 3), 1);
  assert.equal(tabAfter('ArrowRight', 2, 3), 0);
  assert.equal(tabAfter('ArrowLeft', 0, 3), 2);
  assert.equal(tabAfter('Home', 1, 3), 0);
  assert.equal(tabAfter('End', 1, 3), 2);
  assert.equal(tabAfter('Tab', 1, 3), undefined);
  assert.equal(tabAfter('toString', 1, 3), undefined);
});
