import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  countOf,
  directionOf,
  nextSort,
  planetsOf,
  queryOf,
} from 'swarupa-examples/planet-table/planet-table.shared.ts';
import { PLANETS, readView } from 'swarupa-examples/planet-table/planets.ts';

const read = (query: string) => readView(new URLSearchParams(query));
const namesOf = (query: string) => planetsOf(PLANETS, read(query)).map(({ name }) => name);

test('without parameters, the table has all planets by their distance', () => {
  assert.deepEqual(namesOf(''), [
    'Mercury',
    'Venus',
    'Earth',
    'Mars',
    'Jupiter',
    'Saturn',
    'Uranus',
    'Neptune',
  ]);
});

test('the filter finds a part of a name, in upper or lower case and without outer spaces', () => {
  assert.deepEqual(namesOf('planet=+AR+'), ['Earth', 'Mars']);
  assert.deepEqual(namesOf('planet=pluto'), []);
});

test('the sort follows numbers and names, and "-" changes its direction', () => {
  assert.deepEqual(namesOf('planet=ar&sort=diameter'), ['Mars', 'Earth']);
  assert.deepEqual(namesOf('planet=ar&sort=-diameter'), ['Earth', 'Mars']);
  assert.deepEqual(namesOf('sort=name').slice(0, 2), ['Earth', 'Jupiter']);
  assert.deepEqual(namesOf('sort=-name').slice(0, 2), ['Venus', 'Uranus']);
});

test('a wrong or a long parameter does not break the view', () => {
  for (const sort of ['mass', '--name', '-', '', 'toString']) {
    assert.equal(read(`sort=${sort}`).sort, 'distance', sort);
  }
  assert.equal(read(`planet=${'a'.repeat(500)}`).text.length, 100);
});

test('the address has only the parts that are not the standard', () => {
  assert.equal(queryOf({ text: ' ', sort: 'distance' }), '');
  assert.equal(queryOf({ text: ' ar', sort: '-diameter' }), '?planet=ar&sort=-diameter');
  assert.equal(queryOf({ text: 'a&b', sort: 'distance' }), '?planet=a%26b');
});

test('a click on the sorted column changes its direction, and another column starts from low', () => {
  assert.equal(nextSort('distance', 'distance'), '-distance');
  assert.equal(nextSort('-distance', 'distance'), 'distance');
  assert.equal(nextSort('-distance', 'name'), 'name');
});

test('only the sorted column has a direction', () => {
  assert.equal(directionOf('name', 'name'), 'ascending');
  assert.equal(directionOf('-name', 'name'), 'descending');
  assert.equal(directionOf('-name', 'year'), null);
});

test('the count is a correct sentence', () => {
  assert.equal(countOf(8), '8 planets');
  assert.equal(countOf(1), '1 planet');
});
