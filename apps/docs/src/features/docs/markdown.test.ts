import assert from 'node:assert/strict';
import { test } from 'node:test';
import { siteHref } from './markdown.ts';

const from = 'docs/site/start/getting-started.md';

test('a link to a page has the address of the page on the site', () => {
  assert.equal(siteHref(from, '../api/components/define.md'), '/api/components/define');
  assert.equal(siteHref(from, 'how-it-works.md#queue'), '/start/how-it-works#queue');
});

test('a link to another file of the repo goes to GitHub', () => {
  assert.equal(
    siteHref(from, '../../adr/0012-docs-in-markdown.md'),
    'https://github.com/RofiSyahrul/swarupa/blob/main/docs/adr/0012-docs-in-markdown.md',
  );
});

test('other links do not change', () => {
  for (const href of ['https://astro.build/a.md', '#install', '/cities', 'mailto:a@example.com']) {
    assert.equal(siteHref(from, href), href);
  }
});
