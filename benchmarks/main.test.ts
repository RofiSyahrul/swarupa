import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';

const run = (...args: string[]) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'main.ts'), ...args], {
    encoding: 'utf8',
  });

for (const name of ['signals', 'enhancers']) {
  test(`a quick run of ${name} cannot record its results`, () => {
    const { status, stderr } = run(name, '--quick', '--record');
    assert.equal(status, 1);
    assert.match(stderr, /--record needs a full run/);
  });
}

test('an unknown option is an error', () => {
  const { status, stderr } = run('--fast');
  assert.equal(status, 1);
  assert.match(stderr, /--fast/);
});

test('an unknown benchmark is an error with the names of the benchmarks', () => {
  const { status, stderr } = run('signal');
  assert.equal(status, 1);
  assert.match(stderr, /"signal".*signals, enhancers/);
});
