import assert from 'node:assert/strict';
import { test } from 'node:test';
import { define } from './define.ts';
import { each } from './each.ts';
import { flush } from './flush.ts';
import { getAbortSignal } from './scope.ts';
import { computed, effect, signal } from './signals.ts';
import { page } from './testing/dom.ts';
import { onVisible } from './visible.ts';

const abortedOf = (signals: AbortSignal[]) => signals.map(({ aborted }) => aborted);

test('in an effect, the signal aborts before the next run and when the effect stops', () => {
  const name = signal('Ada');
  const requests: AbortSignal[] = [];
  const stop = effect(() => {
    name.value;
    assert.ok(
      requests.every(({ aborted }) => aborted),
      'the old request stops first',
    );
    requests.push(getAbortSignal());
  });
  assert.deepEqual(abortedOf(requests), [false]);
  name.value = 'Alan';
  flush();
  assert.deepEqual(abortedOf(requests), [true, false]);
  stop();
  assert.deepEqual(abortedOf(requests), [true, true]);
});

test('in a computed value, the signal aborts before the next calculation', () => {
  const name = signal('Ada');
  const requests: AbortSignal[] = [];
  const request = computed(() => {
    requests.push(getAbortSignal());
    return name.value;
  });
  assert.equal(request.value, 'Ada');
  name.value = 'Alan';
  assert.equal(request.value, 'Alan');
  assert.deepEqual(abortedOf(requests), [true, false]);
});

test('in a setup, the signal aborts when the component leaves the page', () => {
  const requests: AbortSignal[] = [];
  define('abort-setup', () => {
    requests.push(getAbortSignal(), getAbortSignal());
  });
  const host = page('<abort-setup></abort-setup>');
  flush();
  assert.deepEqual(abortedOf(requests), [false, false]);
  host.remove();
  flush();
  assert.deepEqual(abortedOf(requests), [true, true]);
});

test('in a row, the signal aborts when the row goes away', () => {
  const names = signal(['Ada', 'Alan']);
  const requests = new Map<string, AbortSignal>();
  const stop = effect(() => {
    each(
      page('<ul><template><li></li></template></ul>'),
      () => names.value,
      (name) => name,
      (_row, name) => {
        requests.set(name.value, getAbortSignal());
      },
    );
  });
  names.value = ['Alan'];
  flush();
  assert.deepEqual(abortedOf([...requests.values()]), [true, false]);
  stop();
  assert.deepEqual(abortedOf([...requests.values()]), [true, true]);
});

test('in onVisible, the signal aborts when the scope around it goes away', () => {
  const observer = globalThis.IntersectionObserver;
  let show = () => {};
  globalThis.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback) {
      show = () => {
        const entry = { target, isIntersecting: true } as unknown as IntersectionObserverEntry;
        callback([entry], this as unknown as IntersectionObserver);
      };
    }
    observe() {}
    unobserve() {}
  } as unknown as typeof IntersectionObserver;
  const target = page('<p></p>');
  try {
    const requests: AbortSignal[] = [];
    const stop = effect(() => {
      onVisible(target, () => requests.push(getAbortSignal()));
    });
    show();
    assert.deepEqual(abortedOf(requests), [false]);
    stop();
    assert.deepEqual(abortedOf(requests), [true]);
  } finally {
    globalThis.IntersectionObserver = observer;
  }
});

test('outside a scope, also after await, it throws an error', async () => {
  const message = /getAbortSignal\(\) needs a scope/;
  assert.throws(getAbortSignal, message);
  let request: Promise<AbortSignal> | undefined;
  const stop = effect(() => {
    request = Promise.resolve().then(getAbortSignal);
  });
  await assert.rejects(request as Promise<AbortSignal>, message);
  stop();
});
