import './node.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { define } from 'swarupa';
import { cleanup, mount } from './index.ts';

/** Run a module in a new process, because its error stops the process. */
function run(code: string) {
  const options = { cwd: join(import.meta.dirname, '..'), encoding: 'utf8' } as const;
  return spawnSync(process.execPath, ['--input-type=module', '--eval', code], options);
}

test('an error in a setup sends an error event to the window', () => {
  const failure = new Error('broken setup');
  define('broken-card', () => {
    throw failure;
  });
  const events: ErrorEvent[] = [];
  const listener = (event: ErrorEvent) => {
    event.preventDefault();
    events.push(event);
  };
  window.addEventListener('error', listener);
  mount('<broken-card></broken-card>');
  cleanup();
  window.removeEventListener('error', listener);
  assert.equal(events.length, 1);
  assert.equal(events[0]?.error, failure);
  assert.equal(events[0]?.message, 'Error: broken setup');
});

test('an error that no listener prevents stops the process after the current code', () => {
  const { status, stderr, stdout } = run(`
    import 'swarupa-testing/node';
    window.addEventListener('error', () => console.log('event'));
    reportError(new Error('broken setup'));
    console.log('next line');
  `);
  assert.equal(stdout, 'event\nnext line\n');
  assert.match(stderr, /Error: broken setup/);
  assert.equal(status, 1);
});

test('the import keeps a document and a reportError that exist', () => {
  const { status, stderr } = run(`
    import assert from 'node:assert/strict';
    import { GlobalRegistrator } from '@happy-dom/global-registrator';
    GlobalRegistrator.register();
    const { document } = globalThis;
    const reportError = () => {};
    globalThis.reportError = reportError;
    await import('swarupa-testing/node');
    assert.ok(globalThis.document === document);
    assert.ok(globalThis.reportError === reportError);
  `);
  assert.equal(status, 0, stderr);
});

test('the main entry needs no browser globals to load', () => {
  const { status, stderr } = run("import 'swarupa-testing';");
  assert.equal(status, 0, stderr);
});
