import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neighborsOf, splitPage, stylesOf } from './doc-page.ts';

const pages = ['/start/a', '/guide/b', '/api/setup/c'].map((path) => ({ path }));

test('the next and the previous page are in the same section', () => {
  assert.deepEqual(neighborsOf(pages, '/start/a'), {
    previous: undefined,
    next: { path: '/guide/b' },
  });
  assert.deepEqual(neighborsOf(pages, '/guide/b'), {
    previous: { path: '/start/a' },
    next: undefined,
  });
});

test('the HTML of a page has its parts before, between and after the examples', () => {
  const html =
    '<p>A</p>\n<doc-example data-name="save-button"><code>Save</code></doc-example>\n<h2>B</h2>' +
    '<doc-example data-name="name-field">Name</doc-example>';
  assert.deepEqual(splitPage(html), [
    { html: '<p>A</p>\n' },
    { name: 'save-button', title: '<code>Save</code>' },
    { html: '\n<h2>B</h2>' },
    { name: 'name-field', title: 'Name' },
  ]);
  assert.deepEqual(splitPage('<p>A</p>'), [{ html: '<p>A</p>' }]);
});

test('a table is a part of its own', () => {
  assert.deepEqual(splitPage('<li>A<doc-table><table>B</table></doc-table></li>'), [
    { html: '<li>A' },
    { table: '<table>B</table>' },
    { html: '</li>' },
  ]);
});

test('the results of a benchmark are a part of their own', () => {
  assert.deepEqual(splitPage('<p>A</p><doc-results data-file="signals"></doc-results>'), [
    { html: '<p>A</p>' },
    { results: 'signals' },
  ]);
});

test('a page does not get the CSS of an example that runs on its own page', () => {
  const sheets = { '../../examples/page-header/page-header.css': '/_astro/page-header.css' };
  assert.deepEqual(stylesOf([{ name: 'page-header', title: 'Page header' }], sheets), []);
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

test('a command is a part of its own, also in a list', () => {
  const html =
    '<ol><li><p>A</p><doc-command data-text="npx%20a%20%26%26%20npx%20%22b%22"></doc-command></li></ol>';
  assert.deepEqual(splitPage(html), [
    { html: '<ol><li><p>A</p>' },
    { command: 'npx a && npx "b"' },
    { html: '</li></ol>' },
  ]);
});
