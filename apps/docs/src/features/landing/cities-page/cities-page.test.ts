import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cityIn, resultOf } from './cities-page.ts';

test('the text of the filter has no outer spaces and at most 100 characters', () => {
  assert.equal(cityIn(new URLSearchParams({ city: ' an ' })), 'an');
  assert.equal(cityIn(new URLSearchParams({ city: 'a'.repeat(200) })).length, 100);
  assert.equal(cityIn(new URLSearchParams()), '');
});

test('the result says how many cities the server found', () => {
  assert.equal(resultOf('', 100, 100), 'The server sent all 100 cities.');
  assert.equal(resultOf('band', 1, 100), 'The server found 1 of 100 cities for “band”.');
});
