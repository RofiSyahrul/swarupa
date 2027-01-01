import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { flush } from './flush.ts';
import { createScope, onCleanup } from './scope.ts';
import { effect, type ReadonlySignal, signal } from './signals.ts';
import { page } from './testing/dom.ts';
import { onVisible, readVisible } from './visible.ts';

// happy-dom has no layout, so this observer lets a test decide what is in view. As in a browser, an
// observer answers only for an element that it did not have already.
interface Entry {
  isIntersecting: boolean;
  target: Element;
}
const observers = new Map<string, FakeObserver>();
class FakeObserver {
  readonly observed = new Set<Element>();
  /** The elements that still get their first answer. */
  readonly waiting = new Set<Element>();
  readonly notify: (entries: Entry[]) => void;
  readonly init: IntersectionObserverInit | undefined;
  constructor(callback: (entries: Entry[]) => void, init?: IntersectionObserverInit) {
    if (init?.rootMargin === 'wrong') throw new SyntaxError('rootMargin must be in pixels');
    this.notify = callback;
    this.init = init;
    observers.set(init?.rootMargin ?? '', this);
  }
  observe(element: Element) {
    if (!this.observed.has(element)) this.waiting.add(element);
    this.observed.add(element);
  }
  unobserve(element: Element) {
    this.observed.delete(element);
  }
}
const setObserver = (value: unknown) =>
  Object.defineProperty(globalThis, 'IntersectionObserver', { value, configurable: true });
const observerOf = (margin: string) => {
  const observer = observers.get(margin);
  assert.ok(observer, `no observer has the margin ${margin}`);
  return observer;
};
/** The library gives this margin to the browser when a call has none. */
const NO_MARGIN = '0px';
const notify = (entries: Entry[], margin = NO_MARGIN) => observerOf(margin).notify(entries);
const isObserved = (element: Element, margin = NO_MARGIN) =>
  observerOf(margin).observed.has(element);
const move = (target: Element, isIntersecting: boolean, margin = NO_MARGIN) => {
  if (isObserved(target, margin)) notify([{ isIntersecting, target }], margin);
};
const scrollTo = (target: Element, margin?: string) => move(target, true, margin);
/** The browser gives the first answer for each new observation. */
const answer = (isIntersecting: boolean, margin = NO_MARGIN) => {
  const { waiting } = observerOf(margin);
  const targets = [...waiting];
  waiting.clear();
  notify(
    targets.map((target) => ({ isIntersecting, target })),
    margin,
  );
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
  assert.ok(!observerOf(NO_MARGIN).init?.threshold);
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
  assert.ok(isObserved(element));
  stop();
  assert.equal(isObserved(element), false);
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

test('without a margin, an element at the bottom edge of the screen counts', () => {
  onVisible(page('<p>Text</p>'), () => {});
  assert.equal(observerOf(NO_MARGIN).init?.rootMargin, '0px', 'a margin can hide the last lines');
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

const FAR = '0px 0px -40px 0px';

test('two calls for one element each run at their own margin', () => {
  const element = page('<p>Text</p>');
  const calls: string[] = [];
  onVisible(element, () => calls.push('near'));
  onVisible(element, () => calls.push('far'), { margin: FAR });
  answer(true);
  answer(false, FAR);
  assert.deepEqual(calls, ['near']);
  scrollTo(element, FAR);
  scrollTo(element, FAR);
  assert.deepEqual(calls, ['near', 'far']);
});

test('a call with a margin stops with its function and with its scope', () => {
  const element = page('<p>Text</p>');
  const calls: string[] = [];
  const stop = onVisible(element, () => calls.push('stopped'), { margin: FAR });
  const scope = createScope();
  scope.run(() => {
    onVisible(element, () => calls.push('scope'), { margin: FAR });
  });
  onVisible(element, () => calls.push('stays'), { margin: FAR });
  stop();
  scope.dispose();
  scrollTo(element, FAR);
  assert.deepEqual(calls, ['stays']);
  assert.equal(isObserved(element, FAR), false);
});

test('calls with the same margin get their answer together', () => {
  page('<p>One</p><p>Two</p>');
  const calls: string[] = [];
  let together = 0;
  for (const element of document.querySelectorAll('p')) {
    onVisible(
      element,
      () => {
        calls.push(`${element.textContent} ${together++}`);
      },
      { margin: '10%' },
    );
  }
  answer(true, '10%');
  assert.deepEqual(calls, ['One 0', 'Two 1']);
});

test('a function does not run after another one cancels it', () => {
  const element = page('<p>Text</p>');
  const calls: string[] = [];
  let cancel = () => {};
  onVisible(element, () => {
    calls.push('first');
    cancel();
  });
  cancel = onVisible(element, () => calls.push('second'));
  scrollTo(element);
  assert.deepEqual(calls, ['first']);
});

test('onVisible can wait again in its own function', () => {
  const element = page('<p>Text</p>');
  let calls = 0;
  const wait = () => {
    onVisible(element, () => {
      calls++;
      wait();
    });
  };
  // The signal keeps the observation, so the browser sees one element for both.
  readVisible(element);
  wait();
  answer(true);
  assert.equal(calls, 1);
  answer(true);
  assert.equal(calls, 2);
});

test('an invalid margin throws the error of the browser', () => {
  const element = page('<p>Text</p>');
  assert.throws(() => onVisible(element, () => {}, { margin: 'wrong' }), SyntaxError);
  assert.throws(() => readVisible(element, { margin: 'wrong' }), SyntaxError);
});

test('readVisible is false before the first answer, and then follows the element', () => {
  const element = page('<p>Text</p>');
  const isInView = readVisible(element);
  const seen: boolean[] = [];
  const stop = effect(() => {
    seen.push(isInView.value);
  });
  for (const isIntersecting of [true, false, true]) {
    move(element, isIntersecting);
    flush();
  }
  assert.deepEqual(seen, [false, true, false, true]);
  stop();
});

test('a second signal for an element that is in view gets its value', () => {
  const element = page('<p>Text</p>');
  const first = readVisible(element);
  answer(true);
  const second = readVisible(element);
  let calls = 0;
  onVisible(element, () => calls++);
  assert.deepEqual([first.value, second.value, calls], [true, false, 0]);
  answer(true);
  assert.deepEqual([first.value, second.value, calls], [true, true, 1]);
  scrollTo(element);
  assert.equal(calls, 1);
  move(element, false);
  assert.deepEqual([first.value, second.value], [false, false]);
});

test('readVisible has the option of onVisible', () => {
  const element = page('<p>Text</p>');
  const [near, far] = [readVisible(element), readVisible(element, { margin: FAR })];
  answer(true);
  answer(false, FAR);
  assert.deepEqual([near.value, far.value], [true, false]);
  scrollTo(element, FAR);
  assert.equal(far.value, true);
});

test('readVisible stops with its scope, and keeps its last value', () => {
  const element = page('<p>Text</p>');
  const signals: ReadonlySignal<boolean>[] = [];
  const scope = createScope();
  scope.run(() => {
    signals.push(readVisible(element, { margin: '5px' }));
  });
  answer(true, '5px');
  scope.dispose();
  assert.equal(isObserved(element, '5px'), false);
  notify([{ isIntersecting: false, target: element }], '5px');
  assert.equal(signals[0]?.value, true);
});

test('readVisible is true in a browser without IntersectionObserver', () => {
  setObserver(undefined);
  assert.equal(readVisible(page('<p>Text</p>')).value, true);
});

test('code cannot write the signal of readVisible', () => {
  const isInView = readVisible(page('<p>Text</p>')) as { value: boolean };
  assert.throws(() => {
    isInView.value = true;
  }, TypeError);
  assert.equal(isInView.value, false);
});

test('onVisible also works with an observer that answers immediately, as in many tests', () => {
  class ImmediateObserver extends FakeObserver {
    override observe(target: Element) {
      this.notify([{ isIntersecting: true, target }]);
    }
  }
  setObserver(ImmediateObserver);
  let calls = 0;
  onVisible(page('<p>Text</p>'), () => calls++, { margin: '1px' });
  assert.equal(calls, 1);
});

test('the function of onVisible can read a signal when an observer answers in an effect', () => {
  const element = page('<p>Text</p>');
  const count = signal(1);
  const isShown = signal(false);
  const seen: number[] = [];
  createScope().run(() => {
    onVisible(element, () => seen.push(count.value));
  });
  let lastShown: boolean | undefined;
  effect(() => {
    lastShown = isShown.value;
    if (lastShown) scrollTo(element);
  });
  isShown.value = true;
  flush();
  assert.deepEqual(seen, [1]);

  // A link to a wrong reader gives its error only at the next change.
  count.value = 2;
  isShown.value = false;
  flush();
  assert.equal(lastShown, false, 'the effect still follows its own signal');
});
