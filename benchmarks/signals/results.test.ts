import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkResults, describeSummary, summarize } from './results.ts';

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

test('a case with two levels has both in the file and in the table', () => {
  const medians = [0.361, 0.3, 0.36, 0.302, 0.36];
  const summary = summarize(medians);
  assert.deepEqual(summary, { ms: 0.36, levels: [0.301, 0.36], medians });
  assert.equal(describeSummary(summary), '0.360 (0.301 or 0.360)');
});

test('a case with one level has only its median', () => {
  const medians = [0.361, 0.359, 0.36];
  assert.deepEqual(summarize(medians), { ms: 0.36, medians });
  assert.equal(describeSummary(summarize(medians)), '0.360');
});

test('two levels that are almost equal are one level', () => {
  assert.equal(summarize([0.5, 0.5, 0.52, 0.52, 0.52]).levels, undefined);
});
