import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkResults } from './results.ts';

test('equal results are correct', () => {
  checkResults('Diamond', [
    { engine: 'swarupa', sum: 6, runs: 3 },
    { engine: 'solid', sum: 6, runs: 3 },
  ]);
});

test('a different sum is an error with the case and the result of each engine', () => {
  assert.throws(
    () =>
      checkResults('Diamond', [
        { engine: 'swarupa', sum: 6, runs: 3 },
        { engine: 'solid', sum: 7, runs: 3 },
      ]),
    { message: /"Diamond".*\n.*swarupa: sum 6, 3 runs\n.*solid: sum 7, 3 runs/ },
  );
});

test('a different number of runs is an error, also when the sum is equal', () => {
  assert.throws(() =>
    checkResults('Diamond', [
      { engine: 'swarupa', sum: 0, runs: 3 },
      { engine: 'solid', sum: 0, runs: 0 },
    ]),
  );
});

test('an engine that does no work is an error, also when all engines do that', () => {
  assert.throws(() =>
    checkResults('Diamond', [
      { engine: 'swarupa', sum: 0, runs: 0 },
      { engine: 'solid', sum: 0, runs: 0 },
    ]),
  );
});
