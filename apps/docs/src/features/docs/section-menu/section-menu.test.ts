import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupsOf } from './section-menu.ts';

const page = (id: string, title: string) => ({
  path: `/${id}`,
  folder: id.slice(0, id.lastIndexOf('/')),
  title,
});
const pages = [
  page('start/first', 'First'),
  page('more/limits', 'Known limits'),
  page('api/shared-values/share', 'share()'),
];

test('the menu has the groups of the section that the page is in, without empty groups', () => {
  assert.deepEqual(groupsOf(pages, '/start/first'), [
    { name: 'Start', links: [{ path: '/start/first', title: 'First', isCurrent: true }] },
    { name: 'More', links: [{ path: '/more/limits', title: 'Known limits', isCurrent: false }] },
  ]);
});

test('the name of a group comes from the last folder', () => {
  assert.deepEqual(
    groupsOf(pages, '/api/shared-values/share').map(({ name }) => name),
    ['Shared values'],
  );
});
