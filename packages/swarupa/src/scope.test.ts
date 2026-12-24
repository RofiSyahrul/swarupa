import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createScope, onCleanup } from './scope.ts';

test('dispose runs the cleanups of the scope one time, the last one first', () => {
  const calls: string[] = [];
  const scope = createScope();
  scope.run(() => {
    onCleanup(() => calls.push('first'));
    onCleanup(() => calls.push('second'));
  });
  assert.deepEqual(calls, [], 'nothing runs before dispose');

  scope.dispose();
  assert.deepEqual(calls, ['second', 'first']);

  scope.dispose();
  assert.deepEqual(calls, ['second', 'first'], 'a second dispose does nothing');
});

test('a cleanup that throws is reported and does not stop the others', () => {
  const calls: string[] = [];
  const reported: unknown[] = [];
  // Node has no reportError(). Browsers send its argument to the console and to window.onerror.
  globalThis.reportError = (error) => reported.push(error);
  const failure = new Error('broken cleanup');

  const scope = createScope();
  scope.run(() => {
    onCleanup(() => calls.push('first'));
    onCleanup(() => {
      throw failure;
    });
    onCleanup(() => calls.push('third'));
  });
  scope.dispose();

  assert.deepEqual(calls, ['third', 'first']);
  assert.deepEqual(reported, [failure]);
});

test('run makes the previous scope current again, also when its function throws', () => {
  const calls: string[] = [];
  const outer = createScope();
  const inner = createScope();
  outer.run(() => {
    assert.throws(() =>
      inner.run(() => {
        onCleanup(() => calls.push('inner'));
        throw new Error('broken setup');
      }),
    );
    onCleanup(() => calls.push('outer'));
  });
  onCleanup(() => calls.push('no scope'));

  inner.dispose();
  assert.deepEqual(calls, ['inner']);
  outer.dispose();
  assert.deepEqual(calls, ['inner', 'outer']);
});

test('a scope that runs inside itself is not current after the outer run', () => {
  const calls: string[] = [];
  const scope = createScope();
  scope.run(() => scope.run(() => {}));
  onCleanup(() => calls.push('no scope'));

  scope.dispose();
  assert.deepEqual(calls, []);
});
