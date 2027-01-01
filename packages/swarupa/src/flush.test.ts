import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { within } from '@testing-library/dom';
import { define } from './define.ts';
import { each } from './each.ts';
import { on } from './events.ts';
import { flush } from './flush.ts';
import { onCleanup } from './scope.ts';
import { computed, effect, signal, untracked } from './signals.ts';
import { page, setupUser, throwReportedErrors } from './testing/dom.ts';

const REFUSED =
  /^Error: flush\(\) cannot run in a setup, an effect, a computed value or a cleanup$/;

let reported: string[] = [];
beforeEach(() => {
  reported = [];
  globalThis.reportError = (error) => reported.push(String(error));
});

const WAYS = {
  flush: async () => flush(),
  microtasks: () => new Promise<void>((resolve) => setTimeout(resolve)),
};

/** `flush()` gave its error `times` times, and there was no other error. */
function assertRefused(times: number) {
  assert.equal(reported.length, times);
  for (const error of reported) assert.match(error, REFUSED);
}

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

test('flush runs the effect of a change that could not start a microtask', (t) => {
  const count = signal(0);
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });
  // As near the limit of the call stack.
  const start = t.mock.method(globalThis, 'queueMicrotask', () => {
    throw new RangeError('Maximum call stack size exceeded');
  });
  assert.throws(() => {
    count.value = 1;
  }, RangeError);
  start.mock.restore();
  flush();
  assert.deepEqual(seen, [0, 1]);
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

test('flush in a setup is an error, and the other components start', () => {
  const log: string[] = [];
  define('flushing-card', () => {
    onCleanup(() => log.push('cleanup'));
    flush();
    log.push('after flush');
  });
  define('calm-card', () => {
    log.push('calm');
  });
  page('<div><flushing-card></flushing-card><calm-card></calm-card></div>');
  flush();
  assertRefused(1);
  assert.deepEqual(log, ['cleanup', 'calm']);
});

test('flush in the setup of a row is an error, and the other rows start', () => {
  const log: string[] = [];
  const list = page('<ul><template><li></li></template></ul>');
  each(
    list,
    () => ['a', 'b'],
    (name) => name,
    (_row, name) => {
      if (name.value === 'a') flush();
      log.push(name.value);
    },
  );
  assertRefused(1);
  assert.deepEqual(log, ['b']);
});

test('flush in an effect is an error in each run, and the other effects run', () => {
  const count = signal(1);
  const seen: number[] = [];
  effect(() => {
    count.value;
    flush();
  });
  assertRefused(1);
  effect(() => {
    seen.push(count.value);
  });
  count.value = 2;
  flush();
  assertRefused(2);
  assert.deepEqual(seen, [1, 2]);
});

test('flush in an effect is an error also when a microtask runs the effect', async () => {
  const count = signal(1);
  effect(() => {
    if (count.value > 1) flush();
  });
  count.value = 2;
  await Promise.resolve();
  assertRefused(1);
});

test('flush in untracked in an effect is an error', () => {
  effect(() => untracked(flush));
  assertRefused(1);
});

test('flush in a computed value gives its error to the reader', () => {
  const total = computed(() => {
    flush();
    return 1;
  });
  assert.throws(() => total.value, REFUSED);
  assertRefused(0);
});

test('flush in a cleanup is an error, also when other code stops the effect', () => {
  const log: string[] = [];
  const stop = effect(() => {
    onCleanup(() => log.push('first'));
    onCleanup(flush);
  });
  stop();
  assertRefused(1);
  assert.deepEqual(log, ['first'], 'the other cleanup runs');
});

test('flush in an event handler is an error only when an effect starts the event', async () => {
  const user = setupUser();
  const button = within(page('<div><button>Measure</button></div>')).getByRole('button', {
    name: 'Measure',
  });
  const count = signal(0);
  const seen: string[] = [];
  on(button, 'click', () => {
    try {
      flush();
      seen.push('flushed');
    } catch (error) {
      seen.push(String(error));
    }
  });
  await user.click(button);
  assert.deepEqual(seen, ['flushed']);
  effect(() => {
    if (count.value > 0) button.click();
  });
  count.value = 1;
  flush();
  assert.match(seen[1] ?? '', REFUSED);
  await user.click(button);
  assert.equal(seen[2], 'flushed', 'flush works again after the effect');
});

test('flush in the error handler of the page does not run in the middle of a batch', async () => {
  const count = signal(0);
  const seen: string[] = [];
  globalThis.reportError = () => {
    try {
      flush();
    } catch (error) {
      seen.push(String(error));
    }
  };
  effect(() => {
    if (count.value > 0) throw new Error('broken effect');
  });
  effect(() => {
    seen.push(`run ${count.value}`);
  });
  count.value = 1;
  await Promise.resolve();
  assert.equal(seen.length, 3);
  assert.match(seen[1] ?? '', REFUSED);
  assert.equal(seen[2], 'run 1');
});

test('flush ends with one error when an effect starts itself without an end', () => {
  const count = signal(0);
  effect(() => {
    // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
    if (count.value > 0 && count.value < 1000) count.value += 1;
  });
  count.value = 1;
  flush();
  assert.equal(reported.length, 1);
  assert.match(reported[0] ?? '', /Endless loop/);
});

test('flush in the error handler of the page does not start a new component before a waiting one', async () => {
  const log: string[] = [];
  globalThis.reportError = () => {
    document.body.append(document.createElement('added-card'));
    try {
      flush();
    } catch (error) {
      log.push(String(error));
    }
  };
  define('added-card', () => {
    log.push('added');
  });
  define('failing-card', () => {
    throw new Error('broken setup');
  });
  define('waiting-card', () => {
    log.push('waiting');
  });
  page('<div><failing-card></failing-card><waiting-card></waiting-card></div>');
  await new Promise((resolve) => setTimeout(resolve));
  assert.match(log[0] ?? '', REFUSED);
  assert.deepEqual(log.slice(1), ['waiting', 'added']);
});

test('the components after an error in a setup start in the next batch, in document order', () => {
  const log: string[] = [];
  define('early-card', () => {
    log.push('early');
  });
  define('stopping-card', () => {
    log.push('stopping');
    throw new Error('broken setup');
  });
  define('patient-card', ({ host }) => {
    log.push(host.id);
  });
  const list = page(
    '<div><early-card></early-card><stopping-card></stopping-card><patient-card id="last"></patient-card></div>',
  );
  throwReportedErrors();
  assert.throws(flush, /broken setup/);
  assert.deepEqual(log, ['early', 'stopping']);

  list.lastElementChild?.insertAdjacentHTML(
    'beforebegin',
    '<patient-card id="added"></patient-card>',
  );
  flush();
  flush();
  assert.deepEqual(log, ['early', 'stopping', 'added', 'last']);
});

test('the components after an error in a cleanup stop and start in the next batch', () => {
  const log: string[] = [];
  define('leaving-card', ({ host }) => {
    onCleanup(() => {
      log.push(`stop ${host.id}`);
      if (host.id === 'broken') throw new Error('broken cleanup');
    });
  });
  define('coming-card', () => {
    log.push('start');
  });
  page(
    '<div><leaving-card id="first"></leaving-card><leaving-card id="broken"></leaving-card><leaving-card id="last"></leaving-card></div>',
  );
  flush();

  page('<coming-card></coming-card>');
  throwReportedErrors();
  assert.throws(flush, /broken cleanup/);
  assert.deepEqual(log, ['stop first', 'stop broken']);

  flush();
  flush();
  assert.deepEqual(log, ['stop first', 'stop broken', 'stop last', 'start']);
});

test('the next batch after an error in a microtask runs without flush', async (t) => {
  const log: string[] = [];
  const thrown: string[] = [];
  // happy-dom reports an error in a microtask to the window, as a browser does.
  const onError = ({ message }: ErrorEvent) => thrown.push(message);
  window.addEventListener('error', onError);
  t.after(() => window.removeEventListener('error', onError));
  define('crashing-card', () => {
    throw new Error('broken setup');
  });
  define('next-card', () => {
    log.push('start');
  });
  throwReportedErrors();
  page('<div><crashing-card></crashing-card><next-card></next-card></div>');
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(thrown, ['broken setup']);
  assert.deepEqual(log, ['start']);
});

for (const [way, runWaitingWork] of Object.entries(WAYS)) {
  test(`${way}: an endless loop of an effect and a setup stops with one error at the change`, async () => {
    const failures: unknown[] = [];
    globalThis.reportError = (error) => failures.push(error);
    const tag = `looping-card-${way}`;
    const list = page('<div></div>');
    // Without the work of the last test, the effect gets to the limit before the setup.
    await runWaitingWork();
    const count = signal(0);
    const looping = signal(true);
    let setups = 0;
    let cleanups = 0;
    const changeCount = () => {
      count.value += 1;
    };
    define(tag, () => {
      setups += 1;
      onCleanup(() => {
        cleanups += 1;
      });
      // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
      if (looping.value && setups < 1000) changeCount();
    });
    effect(() => {
      if (count.value > 0) list.append(document.createElement(tag));
    });
    count.value = 1;
    await runWaitingWork();
    assert.ok(setups < 1000, `the guard stops the loop, but ${setups} setups ran`);
    assert.equal(failures.length, 1);
    assert.match(String(failures[0]), /^Error: Endless loop: this change came after 100 batches/);
    assert.match((failures[0] as Error).stack ?? '', /changeCount/, 'it shows the change');
    assert.equal(cleanups, 1, 'the last setup is cleaned up');

    const setupsBefore = setups;
    looping.value = false;
    count.value += 1;
    await runWaitingWork();
    assert.equal(setups, setupsBefore + 1, 'the next change works');
    assert.equal(failures.length, 1);
  });

  test(`${way}: a setup that adds its own component again and again stops with one error`, async () => {
    const tag = `growing-card-${way}`;
    let growing = true;
    let setups = 0;
    let cleanups = 0;
    define(tag, ({ host }) => {
      setups += 1;
      onCleanup(() => {
        cleanups += 1;
      });
      // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
      if (growing && setups < 1000) host.after(document.createElement(tag));
    });
    const list = page(`<div><${tag}></${tag}></div>`);
    await runWaitingWork();
    assert.ok(setups < 1000, `the guard stops the loop, but ${setups} setups ran`);
    assert.equal(reported.length, 1);
    assert.match(
      reported[0] ?? '',
      new RegExp(`^Error: Endless loop: <${tag}></${tag}> came on the page after 100 batches`),
    );
    assert.equal(list.children.length, setups + 1, 'the last element stays without a setup');

    growing = false;
    const setupsBefore = setups;
    list.append(list.lastElementChild as Element);
    await runWaitingWork();
    assert.equal(setups, setupsBefore + 1, 'the last element starts when it comes again');
    list.replaceChildren();
    await runWaitingWork();
    assert.equal(cleanups, setups, 'all cleanups run');
    assert.equal(reported.length, 1);
  });

  test(`${way}: above the limit, a component without a setup does not start when it moves`, async () => {
    const tag = `moving-card-${way}`;
    let setups = 0;
    define(tag, ({ host }) => {
      setups += 1;
      if (setups >= 1000) return;
      const next = document.createElement(tag);
      host.after(next);
      host.before(next);
    });
    page(`<div><${tag}></${tag}></div>`);
    await runWaitingWork();
    assert.ok(setups < 1000, `the guard stops the loop, but ${setups} setups ran`);
    assert.equal(reported.length, 1);
  });

  test(`${way}: above the limit, an active component can move and stop`, async () => {
    const log: string[] = [];
    define(`steady-card-${way}`, () => {
      log.push('setup');
      onCleanup(() => log.push('cleanup'));
    });
    const list = page(
      `<div><steady-card-${way}></steady-card-${way}><steady-card-${way}></steady-card-${way}></div>`,
    );
    const [moved, removed] = list.children as unknown as [Element, Element];
    await runWaitingWork();
    globalThis.reportError = (error) => {
      reported.push(String(error));
      list.append(moved);
      removed.remove();
    };
    let setups = 0;
    define(`refused-card-${way}`, ({ host }) => {
      setups += 1;
      // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
      if (setups < 1000) host.append(document.createElement(`refused-card-${way}`));
    });
    document.body.append(document.createElement(`refused-card-${way}`));
    await runWaitingWork();
    assert.equal(reported.length, 1, 'only the new component gives an error');
    assert.deepEqual(log, ['setup', 'setup', 'cleanup']);
  });

  test(`${way}: many separate changes, and a short chain of effects and setups, are not an endless loop`, async () => {
    const tag = `chained-card-${way}`;
    const list = page('<div></div>');
    const count = signal(0);
    let setups = 0;
    define(tag, () => {
      setups += 1;
      if (count.value % 10 !== 0) count.value += 1;
    });
    effect(() => {
      if (count.value > 0) list.append(document.createElement(tag));
    });
    for (let change = 0; change < 200; change += 1) {
      count.value += 1;
      await runWaitingWork();
    }
    assert.deepEqual(reported, []);
    assert.equal(count.value, 2000);
    assert.equal(setups, 2000);
  });

  test(`${way}: a component that removes itself, and comes back in its cleanup, stops with one error`, async () => {
    const tag = `returning-card-${way}`;
    const list = page(`<div><${tag}></${tag}></div>`);
    let setups = 0;
    define(tag, ({ host }) => {
      setups += 1;
      // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
      if (setups >= 1000) return;
      onCleanup(() => list.append(host));
      host.remove();
    });
    await runWaitingWork();
    assert.ok(setups < 1000, `the guard stops the loop, but ${setups} setups ran`);
    assert.equal(reported.length, 1);
  });

  test(`${way}: an error handler that adds a component does not make the loop continue`, async () => {
    let toasts = 0;
    globalThis.reportError = () => {
      toasts += 1;
      // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
      if (toasts < 1000) document.body.append(document.createElement(`toast-card-${way}`));
    };
    let toastSetups = 0;
    define(`toast-card-${way}`, () => {
      toastSetups += 1;
    });
    let setups = 0;
    define(`noisy-card-${way}`, ({ host }) => {
      setups += 1;
      if (setups < 1000) host.append(document.createElement(`noisy-card-${way}`));
    });
    page(`<noisy-card-${way}></noisy-card-${way}>`);
    await runWaitingWork();
    assert.equal(toasts, 1);

    document.body.append(document.createElement(`toast-card-${way}`));
    await runWaitingWork();
    assert.equal(toastSetups, 1, 'a later component starts');
  });
}

test('after an error handler that throws at the limit, other signals still change', () => {
  throwReportedErrors();
  const count = signal(0);
  effect(() => {
    // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
    if (count.value > 0 && count.value < 1000) count.value += 1;
  });
  count.value = 1;
  assert.throws(flush, /Endless loop/);
  const other = signal(0);
  other.value = 1;
  assert.equal(other.value, 1);
});

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

test('an endless loop of an effect and a MutationObserver stops with one error', async () => {
  await nextTask();
  const element = page('<p data-count="0"></p>');
  const count = signal(0);
  const observer = new MutationObserver(() => {
    try {
      count.value = Number(element.dataset.count);
    } catch (error) {
      // The browser does this for an error in an observer.
      reportError(error);
    }
  });
  observer.observe(element, { attributes: true });
  let looping = true;
  let runs = 0;
  effect(() => {
    runs += 1;
    // The limit of 20,000 is for the test only. Without it, a missing guard blocks the test.
    if (looping && runs < 20_000) element.dataset.count = String(count.value + 1);
  });
  await nextTask();
  assert.ok(runs < 20_000, `the guard stops the loop, but the effect ran ${runs} times`);
  assert.equal(reported.length, 1);
  assert.match(reported[0] ?? '', /Endless loop: this change came after 10000 batches/);

  await nextTask();
  looping = false;
  const runsBefore = runs;
  element.dataset.count = '-1';
  await nextTask();
  assert.equal(runs, runsBefore + 1, 'the effect works in a new task');
  assert.equal(reported.length, 1);
  observer.disconnect();
});

test('a setup that adds its component in a microtask, without an end, stops with one error', async () => {
  await nextTask();
  globalThis.reportError = (error) => {
    reported.push(String(error));
    if (reported.length < 1000) queueMicrotask(() => document.body.append(newCard()));
  };
  const newCard = () => document.createElement('replaced-card');
  let growing = true;
  let setups = 0;
  define('replaced-card', ({ host }) => {
    setups += 1;
    // The limit of 20,000 is for the test only. Without it, a missing guard blocks the test.
    if (growing && setups < 20_000) queueMicrotask(() => host.replaceWith(newCard()));
  });
  page('<replaced-card></replaced-card>');
  await nextTask();
  assert.ok(setups < 20_000, `the guard stops the loop, but ${setups} setups ran`);
  assert.equal(reported.length, 1, 'also when the error handler adds a component later');
  assert.match(reported[0] ?? '', /<replaced-card><\/replaced-card> came on the page after 10000/);

  await nextTask();
  growing = false;
  const setupsBefore = setups;
  page('<replaced-card></replaced-card>');
  await nextTask();
  assert.equal(setups, setupsBefore + 1, 'a component starts in a new task');
});

test('many separate changes in each task are not an endless loop', async () => {
  await nextTask();
  const count = signal(0);
  let runs = 0;
  effect(() => {
    count.value;
    runs += 1;
  });
  for (let task = 0; task < 2; task += 1) {
    for (let change = 0; change < 6000; change += 1) {
      count.value += 1;
      await Promise.resolve();
    }
    await nextTask();
  }
  assert.equal(runs, 12_001);
});

test('many calls of flush in one task are not an endless loop', async () => {
  await nextTask();
  const count = signal(0);
  let runs = 0;
  effect(() => {
    count.value;
    runs += 1;
  });
  for (let change = 0; change < 20_000; change += 1) {
    count.value += 1;
    flush();
  }
  await Promise.resolve();
  count.value += 1;
  await Promise.resolve();
  assert.equal(runs, 20_002);
});

test('separate changes that each add a component are not an endless loop', async () => {
  await nextTask();
  const list = page('<div></div>');
  const count = signal(0);
  let setups = 0;
  define('streamed-card', () => {
    setups += 1;
  });
  effect(() => {
    if (count.value > 0) list.append(document.createElement('streamed-card'));
  });
  for (let change = 0; change < 300; change += 1) {
    count.value += 1;
    await Promise.resolve();
  }
  await nextTask();
  assert.equal(setups, 300);
  assert.deepEqual(reported, []);
});

for (const [way, runWaitingWork] of Object.entries(WAYS)) {
  test(`${way}: a chain of 90 effects that each add a component is not an endless loop`, async () => {
    const list = page('<div></div>');
    const count = signal(0);
    let setups = 0;
    define(`counted-card-${way}`, () => {
      setups += 1;
    });
    effect(() => {
      if (count.value === 0) return;
      list.append(document.createElement(`counted-card-${way}`));
      if (count.value < 90) count.value += 1;
    });
    count.value = 1;
    await runWaitingWork();
    assert.equal(setups, 90);
    assert.deepEqual(reported, []);
  });
}

test('a component that cannot start does not come back when the error handler throws', () => {
  let setups = 0;
  define('stubborn-card', ({ host }) => {
    setups += 1;
    // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
    if (setups < 1000) host.append(document.createElement('stubborn-card'));
  });
  page('<stubborn-card></stubborn-card>');
  throwReportedErrors();
  assert.throws(flush, /<stubborn-card><\/stubborn-card> came on the page after 100 batches/);
  const setupsBefore = setups;
  assert.ok(setupsBefore < 1000);
  flush();
  assert.equal(setups, setupsBefore);
});
