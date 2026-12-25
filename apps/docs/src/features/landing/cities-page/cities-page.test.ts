import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resultOf } from './cities-page.ts';

test('the result says how many cities the server found', () => {
  assert.equal(resultOf(''), 'The server sent all 5 cities.');
  assert.equal(resultOf('an'), 'The server found 1 of 5 cities for “an”.');
});
