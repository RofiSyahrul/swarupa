import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchPages } from './search.ts';

const page = (title: string, text: string, headings: string[] = []) => ({
  path: `/guide/${title.toLowerCase()}`,
  title,
  description: `About ${title}.`,
  headings,
  text,
});
const titles = (pages: ReturnType<typeof page>[], query: string) =>
  searchPages(pages, query).map(({ title }) => title);

test('a page is a result only if it has each word, in upper or lower case', () => {
  const pages = [
    page('Events', 'Swarupa removes the listener.'),
    page('Forms', 'Reset removes it.'),
  ];
  assert.deepEqual(titles(pages, 'LISTENER removes'), ['Events']);
  assert.deepEqual(titles(pages, 'removes'), ['Events', 'Forms']);
  assert.deepEqual(titles(pages, 'window'), []);
});

test('a query without words has no results', () => {
  assert.deepEqual(titles([page('Events', 'Text.')], '  '), []);
});

test('a match in the title comes first, then in a heading, then in the text', () => {
  const pages = [
    page('Tests', 'Wait for a signal here.'),
    page('Lists', 'Use a signal.', ['A signal for each row']),
    page('Signal', 'A value.'),
  ];
  assert.deepEqual(titles(pages, 'signal'), ['Signal', 'Lists', 'Tests']);
});

test('the excerpt shows the first match with full words around it', () => {
  const text = `${'before '.repeat(40)}the listener stops ${'after '.repeat(40)}`.trim();
  const excerpt = searchPages([page('Events', text)], 'listen')[0]?.excerpt ?? '';
  assert.match(excerpt, /^… (?:before )+the listener stops (?:after )+…$/);
  assert.ok(excerpt.length < 160, excerpt);
});

test('a match in the title only shows the description', () => {
  assert.equal(searchPages([page('Events', 'Text.')], 'events')[0]?.excerpt, 'About Events.');
});
