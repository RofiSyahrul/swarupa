import assert from 'node:assert/strict';
import { test } from 'node:test';
import { define } from './define.ts';
import { flush } from './flush.ts';
import { onCleanup } from './scope.ts';
import { effect, signal } from './signals.ts';
import { page } from './testing/dom.ts';

test('flush runs the waiting setups and cleanups immediately, and only one time', async () => {
  const log: string[] = [];
  define('flushed-card', () => {
    log.push('setup');
    onCleanup(() => log.push('cleanup'));
  });
  const element = page('<flushed-card></flushed-card>');
  flush();
  assert.deepEqual(log, ['setup']);
  element.remove();
  flush();
  assert.deepEqual(log, ['setup', 'cleanup']);

  await Promise.resolve();
  assert.deepEqual(log, ['setup', 'cleanup'], 'the microtask has no more work');
});

test('flush runs the waiting effects after the setups', () => {
  const count = signal(1);
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });
  define('counting-card', () => {
    count.value = 2;
  });
  page('<counting-card></counting-card>');
  flush();
  assert.deepEqual(seen, [1, 2]);
});

test('flush also runs the effects that an effect starts', () => {
  const count = signal(1);
  const double = signal(0);
  const seen: number[] = [];
  effect(() => {
    double.value = count.value * 2;
  });
  effect(() => {
    seen.push(double.value);
  });
  count.value = 2;
  flush();
  assert.deepEqual(seen, [2, 4]);
});

test('flush also sets up a component that an effect adds', () => {
  const html = signal('');
  const log: string[] = [];
  define('late-card', () => {
    log.push('setup');
  });
  const list = page('<div></div>');
  effect(() => {
    list.innerHTML = html.value;
  });
  html.value = '<late-card></late-card>';
  flush();
  assert.deepEqual(log, ['setup']);
});
