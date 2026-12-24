import assert from 'node:assert/strict';
import { test } from 'node:test';
import { define } from './define.ts';
import { onCleanup } from './scope.ts';
import { page } from './testing/dom.ts';

test('a setup that throws is reported and cleaned up, and the next component sets up', async () => {
  const log: string[] = [];
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const failure = new Error('broken setup');
  define('broken-card', () => {
    onCleanup(() => log.push('broken: cleanup'));
    throw failure;
  });
  define('good-card', () => {
    log.push('good: setup');
  });

  page('<broken-card>Static text</broken-card><good-card></good-card>');
  await Promise.resolve();
  assert.deepEqual(reported, [failure]);
  assert.deepEqual(log, ['broken: cleanup', 'good: setup']);
});
