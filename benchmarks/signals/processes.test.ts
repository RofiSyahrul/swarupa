import assert from 'node:assert/strict';
import { test } from 'node:test';
import { engines } from './engines.ts';
import { measureInProcess } from './processes.ts';

for (const engine of Object.keys(engines)) {
  test(`${engine} runs all effects after each change`, () => {
    // 10,000 effects see 0, 1, 2 and 3.
    const { sum, runs } = measureInProcess(engine, '1 change starts 10,000 effects', 3);
    assert.deepEqual({ sum, runs }, { sum: 60_000, runs: 40_000 });
  });

  test(`${engine} does not run an effect when the computed value stays the same`, () => {
    const { runs } = measureInProcess(engine, 'Same result, 10,000 effects', 3);
    assert.equal(runs, 10_000);
  });

  test(`${engine} calculates a chain of 1,000 computed values`, () => {
    // The effect sees 1,000, 1,001, 1,002 and 1,003.
    const { sum, runs } = measureInProcess(engine, 'Chain of 1,000 computed values', 3);
    assert.deepEqual({ sum, runs }, { sum: 4006, runs: 4 });
  });

  test(`${engine} runs no effect after it stops`, () => {
    // Each round starts 10,000 effects, stops them, then changes their signal.
    const { runs } = measureInProcess(engine, 'Stop 10,000 effects', 3);
    assert.equal(runs, 30_000);
  });
}

test('each measurement has its own process', () => {
  const pids = [1, 2].map(
    () => measureInProcess('swarupa', 'Diamond with 10 levels, 100 changes', 1).pid,
  );
  assert.equal(new Set([process.pid, ...pids]).size, 3);
});

test('an unknown engine is an error with its name', () => {
  assert.throws(() => measureInProcess('unknown', 'Stop 10,000 effects', 1), /engine "unknown"/);
});
