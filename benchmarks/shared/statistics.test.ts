import assert from 'node:assert/strict';
import { test } from 'node:test';
import { median, splitLevels, takeTurns } from './statistics.ts';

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

test('the times of a case with two levels have two groups', () => {
  // The 15 processes of a real run: "10,000 signals change, 1 effect each", Swarupa.
  const low = [0.3, 0.301, 0.301, 0.302, 0.302, 0.302, 0.319, 0.319];
  const high = [0.359, 0.36, 0.36, 0.361, 0.361, 0.361, 0.361];
  assert.deepEqual(splitLevels([...high, ...low], 2), [low, high]);
});

const oneLevel = {
  'the times have no gap': [1, 1.01, 1.02, 1.03, 1.04, 1.05],
  'only one time is far from the others': [1, 1.01, 1.02, 1.03, 1.04, 2],
  'the gap is smaller than the groups': [1, 1.1, 1.2, 1.35, 1.45, 1.55],
  'there is only one time': [1],
  'there are no times': [],
};

for (const [name, times] of Object.entries(oneLevel)) {
  test(`there is one level when ${name}`, () => {
    assert.equal(splitLevels(times, 2), undefined);
  });
}
