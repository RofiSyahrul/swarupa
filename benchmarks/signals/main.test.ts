import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';

const run = (...args: string[]) =>
  spawnSync(process.execPath, [join(import.meta.dirname, 'main.ts'), ...args], {
    encoding: 'utf8',
  });

test('a quick run cannot record its results', () => {
  const { status, stderr } = run('--quick', '--record');
  assert.equal(status, 1);
  assert.match(stderr, /--record needs a full run/);
});

test('an unknown option is an error', () => {
  const { status, stderr } = run('--fast');
  assert.equal(status, 1);
  assert.match(stderr, /--fast/);
});
