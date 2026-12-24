import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { flush } from './flush.ts';
import { createScope, onCleanup } from './scope.ts';
import { effect, signal } from './signals.ts';
import { page } from './testing/dom.ts';
import { onVisible } from './visible.ts';

// happy-dom has no layout, so this observer lets a test decide what is in view.
type Callback = (entries: { isIntersecting: boolean; target: Element }[]) => void;
const observed = new Set<Element>();
let options: IntersectionObserverInit | undefined;
let notify: Callback = () => {};
class FakeObserver {
  constructor(callback: Callback, init?: IntersectionObserverInit) {
    notify = callback;
    options = init;
  }
  observe(element: Element) {
    observed.add(element);
  }
  unobserve(element: Element) {
    observed.delete(element);
  }
}
const setObserver = (value: unknown) =>
  Object.defineProperty(globalThis, 'IntersectionObserver', { value, configurable: true });
const scrollTo = (target: Element) => {
  if (observed.has(target)) notify([{ isIntersecting: true, target }]);
};
beforeEach(() => setObserver(FakeObserver));

test('onVisible runs its function one time, when the element comes into view', () => {
  const element = page('<p>Text</p>');
  let calls = 0;
  onVisible(element, () => calls++);
  assert.equal(calls, 0);
  notify([{ isIntersecting: false, target: element }]);
  assert.equal(calls, 0);
  scrollTo(element);
  scrollTo(element);
  assert.equal(calls, 1);
});

test('one visible pixel is sufficient, so an element taller than the screen counts', () => {
  onVisible(page('<p>Text</p>'), () => {});
  assert.equal(options?.threshold, 0);
});

test('onVisible stops when its scope goes away, and other functions continue', () => {
  const element = page('<p>Text</p>');
  const calls: string[] = [];
  const scope = createScope();
  scope.run(() => {
    onVisible(element, () => calls.push('scope'));
  });
  onVisible(element, () => calls.push('no scope'));
  scope.dispose();
  scrollTo(element);
  assert.deepEqual(calls, ['no scope']);
});

test('the browser stops the observation when no function is left', () => {
  const element = page('<p>Text</p>');
  const stop = onVisible(element, () => {});
  assert.ok(observed.has(element));
  stop();
  assert.equal(observed.has(element), false);
});

test('onVisible runs its function immediately in a browser without IntersectionObserver', () => {
  setObserver(undefined);
  let calls = 0;
  onVisible(page('<p>Text</p>'), () => calls++);
  assert.equal(calls, 1);
});

test('a function that throws is reported and does not stop the others', () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const failure = new Error('broken function');
  const [one, two] = [page('<p>Text</p>'), document.createElement('p')];
  const calls: string[] = [];
  onVisible(one, () => {
    throw failure;
  });
  onVisible(two, () => calls.push('two'));
  notify([one, two].map((target) => ({ isIntersecting: true, target })));
  assert.deepEqual(calls, ['two']);
  assert.deepEqual(reported, [failure]);
});

test('the function runs in the scope of the caller, so its cleanup runs with that scope', () => {
  const element = page('<p>Text</p>');
  const log: string[] = [];
  const scope = createScope();
  scope.run(() => {
    onVisible(element, () => {
      log.push('visible');
      onCleanup(() => log.push('cleanup'));
    });
  });
  scrollTo(element);
  assert.deepEqual(log, ['visible']);
  scope.dispose();
  assert.deepEqual(log, ['visible', 'cleanup']);
});

test('an element at the bottom edge of the screen counts', () => {
  onVisible(page('<p>Text</p>'), () => {});
  assert.equal(options?.rootMargin, undefined, 'a margin can hide the last lines of the page');
});

test('the function of onVisible can call flush, also in the scope of a component', () => {
  const element = page('<p>Text</p>');
  const count = signal(1);
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });
  createScope().run(() => {
    onVisible(element, () => {
      count.value = 2;
      flush();
      seen.push(0);
    });
  });
  scrollTo(element);
  assert.deepEqual(seen, [1, 2, 0]);
});

test('flush in the function of onVisible does not give its scope to other work', () => {
  const element = page('<p>Text</p>');
  const count = signal(1);
  const log: string[] = [];
  const scope = createScope();
  effect(() => {
    count.value;
    // A cleanup runs outside its effect, so this one belongs to nothing.
    onCleanup(() => onCleanup(() => log.push('incorrect owner')));
  });
  scope.run(() => {
    onVisible(element, () => {
      count.value = 2;
      flush();
    });
  });
  scrollTo(element);
  scope.dispose();
  assert.deepEqual(log, []);
});
