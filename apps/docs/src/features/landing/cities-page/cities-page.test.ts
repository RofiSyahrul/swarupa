import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matches } from 'swarupa-examples/city-filter/city-filter.shared.ts';
import { cityIn, resultOf } from './cities-page.ts';

test('the text of the filter has no outer spaces and at most 100 characters', () => {
  assert.equal(cityIn(new URLSearchParams({ city: ' an ' })), 'an');
  assert.equal(cityIn(new URLSearchParams({ city: 'a'.repeat(200) })).length, 100);
  assert.equal(cityIn(new URLSearchParams()), '');
});

test('the result says how many cities the server found', () => {
  assert.equal(resultOf(''), 'The server sent all 100 cities.');
  assert.equal(resultOf('band'), 'The server found 1 of 100 cities for “band”.');
});

test('a city matches a part of its name, in upper or lower case and without outer spaces', () => {
  assert.equal(matches('Bandung', ' DUNG '), true);
  assert.equal(matches('Bandung', ''), true);
  assert.equal(matches('Bandung', 'osaka'), false);
});
