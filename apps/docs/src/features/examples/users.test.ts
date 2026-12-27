import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findUsers } from './users.ts';

test('the search finds a part of a name, in upper or lower case and without outer spaces', () => {
  assert.deepEqual(findUsers(' GAR '), [
    { id: '11', name: 'Figarland Garling' },
    { id: '12', name: 'Figarland Shamrock' },
    { id: '26', name: 'Monkey D. Garp' },
    { id: '29', name: 'Trafalgar D. Water Law' },
  ]);
  assert.deepEqual(findUsers('xyz'), []);
});

test('an empty search finds nobody', () => {
  assert.deepEqual(findUsers(' '), []);
});

test('an answer has at most 10 users', () => {
  assert.equal(findUsers('a').length, 10);
});
