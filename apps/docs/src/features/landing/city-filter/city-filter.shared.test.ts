import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matches } from './city-filter.shared.ts';

test('a city matches a part of its name, in upper or lower case and without outer spaces', () => {
  assert.equal(matches('Bandung', ' DUNG '), true);
  assert.equal(matches('Bandung', ''), true);
  assert.equal(matches('Bandung', 'osaka'), false);
});
