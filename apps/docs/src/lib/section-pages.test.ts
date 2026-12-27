import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REDIRECTS, SECTION_PAGES_FOR_SEARCH } from './section-pages.ts';

test('the address of each group without a page redirects to the group on the index page', () => {
  assert.deepEqual(REDIRECTS, {
    '/start': '/guide#start',
    '/more': '/guide#more',
    '/api/setup': '/api#setup',
    '/api/signals': '/api#signals',
    '/api/page': '/api#page',
    '/api/shared-values': '/api#shared-values',
  });
});

test('the search gets the names of the groups, and not the pages in the lists', () => {
  const [guide, api] = SECTION_PAGES_FOR_SEARCH;
  assert.deepEqual(guide?.headings, ['Start', 'Guide', 'More']);
  assert.deepEqual(api?.headings, ['Setup', 'Signals', 'Page', 'Shared values']);
  assert.equal(api?.text, api?.description);
});
