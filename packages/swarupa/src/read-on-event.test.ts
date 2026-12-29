import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flush } from './flush.ts';
import { readOnEvent } from './read-on-event.ts';
import { createScope } from './scope.ts';
import { effect, type ReadonlySignal } from './signals.ts';
import { page } from './testing/dom.ts';

test('the signal has the value at the start, and after each event', () => {
  const target = page('<p></p>');
  let count = 1;
  const signal = readOnEvent(target, 'save', () => count);
  const seen: number[] = [];
  const stop = effect(() => {
    seen.push(signal.value);
  });
  count = 2;
  assert.equal(signal.value, 1, 'without an event, the signal keeps its value');
  target.dispatchEvent(new Event('save'));
  assert.equal(signal.value, 2, 'the signal changes during the event');
  flush();
  target.dispatchEvent(new Event('save'));
  flush();
  assert.deepEqual(seen, [1, 2], 'the same value runs no effect');
  stop();
});

test('the function gets the event, and undefined at the start', () => {
  const target = page('<p></p>');
  const name = readOnEvent(target, 'color-select', (event) =>
    event instanceof CustomEvent ? event.detail : 'none',
  );
  assert.equal(name.value, 'none');
  target.dispatchEvent(new CustomEvent('color-select', { detail: 'red' }));
  assert.equal(name.value, 'red');
});

test('the signal follows each event of a list until its scope goes away', () => {
  let count = 0;
  let signal: ReadonlySignal<number> | undefined;
  const scope = createScope();
  scope.run(() => {
    signal = readOnEvent(window, ['online', 'offline'], () => count++);
  });
  assert.equal(signal?.value, 0);
  window.dispatchEvent(new Event('online'));
  assert.equal(signal?.value, 1);
  window.dispatchEvent(new Event('offline'));
  assert.equal(signal?.value, 2);
  scope.dispose();
  window.dispatchEvent(new Event('online'));
  window.dispatchEvent(new Event('offline'));
  assert.equal(signal?.value, 2, 'the signal keeps its last value');
});

test('with capture, the signal follows an event that does not bubble', () => {
  const root = page('<section><details></details></section>');
  const count = () => root.querySelectorAll('.seen').length;
  const without = readOnEvent(root, 'my-toggle', count);
  const withCapture = readOnEvent(root, 'my-toggle', count, { capture: true });
  const details = root.querySelector('details');
  details?.classList.add('seen');
  details?.dispatchEvent(new Event('my-toggle'));
  assert.deepEqual([without.value, withCapture.value], [0, 1]);
});

test('code cannot write the signal', () => {
  const signal = readOnEvent(window, 'resize', () => 1) as { value: number };
  assert.throws(() => {
    signal.value = 2;
  }, TypeError);
  assert.equal(signal.value, 1);
});
