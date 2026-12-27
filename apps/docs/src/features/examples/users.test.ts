import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findUsers } from './users.ts';

test('the search finds a part of a name, in upper or lower case and without outer spaces', () => {
  assert.deepEqual(findUsers(' RO '), [
    { id: '2', name: 'Roronoa Zoro' },
    { id: '7', name: 'Nico Robin' },
    { id: '9', name: 'Brook' },
    { id: '19', name: 'Carrot' },
  ]);
  assert.deepEqual(findUsers('xyz'), []);
});

test('an empty search finds nobody', () => {
  assert.deepEqual(findUsers(' '), []);
});
