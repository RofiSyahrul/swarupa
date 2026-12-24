import assert from 'node:assert/strict';
import { test } from 'node:test';
import { define } from './define.ts';
import { onCleanup } from './scope.ts';
import { page } from './testing/dom.ts';

/** Define `tag` and return the log of its setups and cleanups. */
function logOf(tag: string): string[] {
  const log: string[] = [];
  define(tag, () => {
    log.push('setup');
    onCleanup(() => log.push('cleanup'));
  });
  return log;
}

test('a component that moves in one task keeps its state', async () => {
  const log = logOf('moved-later');
  const element = page('<moved-later></moved-later>');
  await Promise.resolve();
  assert.deepEqual(log, ['setup']);

  element.remove();
  document.body.append(element);
  await Promise.resolve();
  assert.deepEqual(log, ['setup']);
});

test('a component that moves before its setup sets up one time', async () => {
  const log = logOf('moved-early');
  const element = page('<moved-early></moved-early>');
  element.remove();
  document.body.append(element);
  await Promise.resolve();
  assert.deepEqual(log, ['setup']);
});

test('a component that returns in a later task sets up again', async () => {
  const log = logOf('comes-back');
  const element = page('<comes-back></comes-back>');
  await Promise.resolve();
  element.remove();
  await Promise.resolve();
  assert.deepEqual(log, ['setup', 'cleanup']);

  document.body.append(element);
  await Promise.resolve();
  assert.deepEqual(log, ['setup', 'cleanup', 'setup']);

  element.remove();
  await Promise.resolve();
  assert.deepEqual(log, ['setup', 'cleanup', 'setup', 'cleanup']);
});
