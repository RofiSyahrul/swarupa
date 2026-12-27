import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findUsers } from './users.ts';

test('the search finds a part of a name, in upper or lower case and without outer spaces', () => {
  assert.deepEqual(findUsers(' DA '), [
    { id: '1', name: 'Ada' },
    { id: '5', name: 'Dana' },
    { id: '20', name: 'Yolanda' },
  ]);
  assert.deepEqual(findUsers('xyz'), []);
});

test('an empty search finds nobody', () => {
  assert.deepEqual(findUsers(' '), []);
});
