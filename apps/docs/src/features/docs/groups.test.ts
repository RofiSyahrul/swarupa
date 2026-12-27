import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupsOf } from './groups.ts';

const page = (id: string, title: string) => ({
  path: `/${id}`,
  folder: id.slice(0, id.lastIndexOf('/')),
  title,
  description: `About ${title}.`,
});
const first = page('start/first', 'First');
const limits = page('more/limits', 'Known limits');
const share = page('api/shared-values/share', 'share()');
const pages = [first, limits, share];

test('a page has the groups of its section, without empty groups', () => {
  assert.deepEqual(groupsOf(pages, '/start/first'), [
    { id: 'start', name: 'Start', pages: [first] },
    { id: 'more', name: 'More', pages: [limits] },
  ]);
});

test('an index page has the groups of its section too', () => {
  assert.deepEqual(groupsOf(pages, '/guide'), groupsOf(pages, '/start/first'));
});

test('the name and the id of a group come from the last folder', () => {
  assert.deepEqual(groupsOf(pages, '/api'), [
    { id: 'shared-values', name: 'Shared values', pages: [share] },
  ]);
});
