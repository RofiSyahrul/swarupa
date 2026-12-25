import assert from 'node:assert/strict';
import { test } from 'node:test';
import { median, takeTurns } from './statistics.ts';

test('the median is the middle number, also when the numbers have no order', () => {
  assert.equal(median([10, 2, 1]), 2);
});

test('the median of an even number of numbers is between the two middle ones', () => {
  assert.equal(median([4, 1, 3, 2]), 2.5);
});

test('each turn starts with another name', () => {
  const turns = [0, 1, 2, 3].map((turn) => takeTurns(['a', 'b', 'c'], turn).join(''));
  assert.deepEqual(turns, ['abc', 'bca', 'cab', 'abc']);
});
