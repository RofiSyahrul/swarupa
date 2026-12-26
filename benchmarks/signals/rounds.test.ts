import assert from 'node:assert/strict';
import { test } from 'node:test';
import { timeRounds } from './rounds.ts';

test('the times have only the work of the rounds after the warm-up', (t) => {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  const works = [50, 40, 3, 2, 1];
  const calls: string[] = [];
  const work = {
    before: () => {
      now += 1000;
      calls.push('before');
    },
    run: () => {
      now += works.shift() ?? 0;
      calls.push('run');
    },
    after: () => {
      now += 1000;
      calls.push('after');
    },
  };

  assert.deepEqual(timeRounds(work, { warmUp: 2, rounds: 3 }), [3, 2, 1]);
  assert.deepEqual(calls, Array(5).fill(['before', 'run', 'after']).flat());
});
