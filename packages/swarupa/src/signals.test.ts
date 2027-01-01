import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { createScope, onCleanup } from './scope.ts';
import { computed, effect, runEffects, signal, untracked } from './signals.ts';

test('an effect runs immediately, and again in a microtask when a signal that it read changes', async () => {
  const count = signal(1);
  const other = signal('a');
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });
  assert.deepEqual(seen, [1], 'the first run is immediate');

  count.value = 2;
  assert.equal(count.value, 2, 'the new value is ready immediately');
  assert.deepEqual(seen, [1], 'the new run waits');
  await Promise.resolve();
  assert.deepEqual(seen, [1, 2]);

  count.value = 2;
  other.value = 'b';
  await Promise.resolve();
  assert.deepEqual(seen, [1, 2], 'the same value and another signal do not start the effect');
});

test('an effect follows a signal that it reads for the first time in a later run', async () => {
  const show = signal(false);
  const name = signal('apple');
  const seen: string[] = [];
  effect(() => {
    seen.push(show.value ? name.value : 'Hidden');
  });

  show.value = true;
  await Promise.resolve();
  name.value = 'banana';
  await Promise.resolve();

  assert.deepEqual(seen, ['Hidden', 'apple', 'banana']);
});

test('a read outside an effect does not add the last effect to the signal', async () => {
  const count = signal(1);
  const other = signal('a');
  let runs = 0;
  effect(() => {
    runs += 1;
    count.value;
  });

  assert.equal(other.value, 'a', 'this read is after the effect, not in it');
  other.value = 'b';
  await Promise.resolve();

  assert.equal(runs, 1);
});

test('many changes in the same task start an effect only one time', async () => {
  const first = signal('apple');
  const last = signal('plum');
  const seen: string[] = [];
  effect(() => {
    seen.push(`${first.value} ${last.value}`);
  });

  first.value = 'banana';
  first.value = 'cherry';
  last.value = 'date';
  await Promise.resolve();
  assert.deepEqual(seen, ['apple plum', 'cherry date']);

  last.value = 'elderberry';
  await Promise.resolve();
  assert.deepEqual(
    seen,
    ['apple plum', 'cherry date', 'cherry elderberry'],
    'a later change starts it again',
  );
});

test('an effect does not follow a signal that its last run did not read', async () => {
  const show = signal(true);
  const name = signal('apple');
  const seen: string[] = [];
  effect(() => {
    seen.push(show.value ? name.value : 'Hidden');
  });

  show.value = false;
  await Promise.resolve();
  name.value = 'banana';
  await Promise.resolve();
  assert.deepEqual(seen, ['apple', 'Hidden'], 'the last run did not read the name');

  show.value = true;
  await Promise.resolve();
  name.value = 'cherry';
  await Promise.resolve();
  assert.deepEqual(
    seen,
    ['apple', 'Hidden', 'banana', 'cherry'],
    'the effect follows the name again',
  );
});

test('an effect stops with its scope, also when it already waits', async () => {
  const count = signal(1);
  const seen: number[] = [];
  const scope = createScope();
  scope.run(() => {
    effect(() => {
      seen.push(count.value);
    });
  });

  count.value = 2;
  scope.dispose();
  await Promise.resolve();
  assert.deepEqual(seen, [1], 'the waiting run does not start');

  count.value = 3;
  await Promise.resolve();
  assert.deepEqual(seen, [1], 'a later change does not start it');
});

test('effect gives a function that stops it, also from an earlier effect in the same batch', async () => {
  const count = signal(1);
  const seen: string[] = [];
  let stopSecond = () => {};
  effect(() => {
    seen.push(`first ${count.value}`);
    if (count.value === 2) stopSecond();
  });
  stopSecond = effect(() => {
    seen.push(`second ${count.value}`);
  });
  effect(() => {
    seen.push(`third ${count.value}`);
  });

  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, ['first 1', 'second 1', 'third 1', 'first 2', 'third 2']);
});

test('the browser can free an effect that stops itself and then reads a signal', async () => {
  setFlagsFromString('--expose-gc');
  const collectGarbage: () => void = runInNewContext('gc');
  const done = signal(false);
  const today = signal(1);

  function startEffect() {
    const element = { name: 'removed element' };
    let stop = () => {};
    stop = effect(() => {
      element.name;
      if (done.value) {
        stop();
        today.value;
      }
    });
    return new WeakRef(element);
  }
  const element = startEffect();
  done.value = true;
  await new Promise((resolve) => setTimeout(resolve));
  collectGarbage();

  assert.equal(element.deref(), undefined);
  assert.equal(today.value, 1, 'the signal itself is still in use');
});

test('the browser can free the effects that waited for a batch with another one', async () => {
  setFlagsFromString('--expose-gc');
  const collectGarbage: () => void = runInNewContext('gc');
  const count = signal(0);
  let runs = 0;
  const scope = createScope();

  function startEffect() {
    const element = { name: 'removed element' };
    scope.run(() => {
      effect(() => {
        element.name;
        count.value;
      });
    });
    return new WeakRef(element);
  }
  const before = startEffect();
  effect(() => {
    count.value;
    runs++;
  });
  const after = startEffect();
  count.value = 1;
  await Promise.resolve();
  scope.dispose();
  await new Promise((resolve) => setTimeout(resolve));
  collectGarbage();

  assert.equal(before.deref(), undefined);
  assert.equal(after.deref(), undefined);
  count.value = 2;
  await Promise.resolve();
  assert.equal(runs, 3, 'the effect between them still runs');
});

test('a cleanup in an effect runs before the next run, and when the effect stops', async () => {
  const count = signal(1);
  const log: string[] = [];
  const stop = effect(() => {
    const value = count.value;
    log.push(`run ${value}`);
    onCleanup(() => log.push(`cleanup ${value}`));
  });

  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(log, ['run 1', 'cleanup 1', 'run 2']);

  stop();
  assert.deepEqual(log, ['run 1', 'cleanup 1', 'run 2', 'cleanup 2']);
});

test('an effect in an effect stops before the next run of the outer one', async () => {
  const outer = signal('a');
  const inner = signal(1);
  const seen: string[] = [];
  effect(() => {
    const name = outer.value;
    effect(() => {
      seen.push(`${name}${inner.value}`);
    });
  });

  outer.value = 'b';
  await Promise.resolve();
  inner.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, ['a1', 'b1', 'b2'], 'the inner effect of the first run does not run');
});

test('an effect that throws is reported, and it runs again after the next change', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const failure = new Error('broken effect');
  const count = signal(1);
  const seen: string[] = [];
  effect(() => {
    if (count.value < 3) throw failure;
    seen.push(`first ${count.value}`);
  });
  assert.deepEqual(reported, [failure], 'the first run does not throw to its caller');
  effect(() => {
    seen.push(`second ${count.value}`);
  });

  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(reported, [failure, failure]);
  assert.deepEqual(seen, ['second 1', 'second 2'], 'the other effect continues');

  count.value = 3;
  await Promise.resolve();
  assert.deepEqual(seen, ['second 1', 'second 2', 'first 3', 'second 3']);
});

test('an endless loop of effects stops with one error, and the next change works', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const looping = signal(true);
  const count = signal(0);
  let runs = 0;
  effect(() => {
    runs += 1;
    // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
    if (looping.value && runs < 1000) count.value += 1;
  });
  await new Promise((resolve) => setTimeout(resolve));
  assert.ok(runs < 1000, `the guard stops the loop, but the effect ran ${runs} times`);
  assert.equal(reported.length, 1);
  assert.match(String(reported[0]), /loop/i);
  assert.match(
    (reported[0] as Error).stack ?? '',
    /signals\.test\.ts/,
    'it shows the line in the effect',
  );

  const runsBefore = runs;
  looping.value = false;
  await new Promise((resolve) => setTimeout(resolve));
  assert.equal(runs, runsBefore + 1, 'the effect still works');
});

test('many separate changes, or a short chain of effects, are not an endless loop', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const count = signal(0);
  let runs = 0;
  effect(() => {
    runs += 1;
    if (count.value % 10 !== 0) count.value += 1;
  });

  for (let change = 0; change < 200; change += 1) {
    count.value += 1;
    await new Promise((resolve) => setTimeout(resolve));
  }
  assert.deepEqual(reported, []);
  assert.equal(count.value, 2000);
  assert.equal(runs, 2001);
});

test('one batch with many effects is not an endless loop', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const first = signal(0);
  const second = signal(0);
  const last = signal(0);
  effect(() => {
    last.value;
  });
  let runs = 0;
  effect(() => {
    second.value = first.value;
  });
  for (let index = 0; index < 150; index += 1) {
    effect(() => {
      last.value = second.value;
      runs += 1;
    });
  }

  first.value = 1;
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(reported, []);
  assert.equal(runs, 300);
});

test('an endless loop stops when two effects change the same signal', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const count = signal(0);
  let runs = 0;
  const addOne = () => {
    runs += 1;
    // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
    if (runs < 1000) count.value += 1;
  };
  effect(addOne);
  effect(addOne);

  await new Promise((resolve) => setTimeout(resolve));
  assert.ok(runs < 1000, `the guard stops the loop, but the effects ran ${runs} times`);
  assert.equal(reported.length, 2, 'one error for each effect');
});

test('a computed value calculates only when code reads it, and one time for each change', () => {
  const count = signal(2);
  let calculations = 0;
  const double = computed(() => {
    calculations += 1;
    return count.value * 2;
  });
  assert.equal(calculations, 0, 'no code reads it yet');

  assert.equal(double.value, 4);
  assert.equal(double.value, 4);
  assert.equal(calculations, 1, 'the second read gets the kept result');

  count.value = 3;
  count.value = 5;
  assert.equal(calculations, 1, 'a change does not calculate');
  assert.equal(double.value, 10, 'the next read never gets the old result');
  assert.equal(calculations, 2);
});

test('an effect follows a computed value, and never sees an old one', async () => {
  const count = signal(1);
  const double = computed(() => count.value * 2);
  const text = computed(() => `double is ${double.value}`);
  const seen: string[] = [];
  effect(() => {
    seen.push(text.value);
  });
  effect(() => {
    seen.push(`${count.value}: ${text.value}`);
  });
  assert.deepEqual(seen, ['double is 2', '1: double is 2']);

  seen.length = 0;
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen.sort(), ['2: double is 4', 'double is 4'], 'each effect runs one time');
});

test('each effect that reads a computed value follows it, also when the result is not stale', async () => {
  const count = signal(1);
  const double = computed(() => count.value * 2);
  const seen: string[] = [];
  effect(() => {
    seen.push(`first ${double.value}`);
  });
  effect(() => {
    seen.push(`second ${double.value}`);
  });

  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, ['first 2', 'second 2', 'first 4', 'second 4']);
});

test('a computed value that throws gives the error to its reader, and works after the next change', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const failure = new Error('broken calculation');
  const count = signal(1);
  const double = computed(() => {
    if (count.value === 1) throw failure;
    return count.value * 2;
  });
  const seen: number[] = [];
  effect(() => {
    seen.push(double.value);
  });
  assert.deepEqual(reported, [failure]);
  assert.throws(() => double.value, failure, 'a second read does not get an empty result');

  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, [4]);
});

test('a signal does not keep a computed value in memory after its scope goes away', async () => {
  setFlagsFromString('--expose-gc');
  const collectGarbage: () => void = runInNewContext('gc');
  const today = signal(1);
  const scope = createScope();

  function startComponent() {
    const element = { name: 'removed element' };
    scope.run(() => {
      const label = computed(() => `${element.name} ${today.value}`);
      assert.equal(label.value, 'removed element 1');
    });
    return new WeakRef(element);
  }
  const element = startComponent();
  scope.dispose();
  await new Promise((resolve) => setTimeout(resolve));
  collectGarbage();

  assert.equal(element.deref(), undefined);
  assert.equal(today.value, 1, 'the signal itself is still in use');
});

test('a read after the scope went away does not get an old result', () => {
  const count = signal(1);
  const scope = createScope();
  const values: { readonly value: number }[] = [];
  scope.run(() => {
    values.push(computed(() => count.value * 2));
  });
  const [double] = values;
  assert.equal(double?.value, 2);
  scope.dispose();

  count.value = 5;
  assert.equal(double?.value, 10);
  count.value = 7;
  assert.equal(double?.value, 14);
});

test('an endless loop does not leave an old value in other effects and computed values', async () => {
  globalThis.reportError = () => {};
  const count = signal(0);
  const copies = [computed(() => count.value), computed(() => count.value)];
  let runs = 0;
  let seen = 0;
  effect(() => {
    runs += 1;
    // The limit of 1,000 is for the test only. Without it, a missing guard blocks the test.
    if (runs < 1000) count.value += 1;
  });
  effect(() => {
    seen = count.value;
  });
  for (const copy of copies) effect(() => void copy.value);

  await new Promise((resolve) => setTimeout(resolve));
  assert.ok(runs < 1000);
  assert.deepEqual([seen, ...copies.map((copy) => copy.value)], Array(3).fill(count.value));
});

test('an effect that stops itself also undoes the work that it starts after that', async () => {
  const done = signal(false);
  const count = signal(1);
  const log: string[] = [];
  let stop = () => {};
  stop = effect(() => {
    if (!done.value) return;
    stop();
    onCleanup(() => log.push('cleanup'));
    effect(() => {
      log.push(`inner ${count.value}`);
    });
  });
  done.value = true;
  await Promise.resolve();
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(log, ['inner 1', 'cleanup']);
});

test('a diamond with many levels takes one calculation for each value', async () => {
  const count = signal(1);
  let calculations = 0;
  const counted = (fn: () => number) =>
    computed(() => {
      calculations += 1;
      return fn();
    });
  let last: { readonly value: number } = count;
  for (let level = 0; level < 40; level++) {
    const previous = last;
    const left = counted(() => previous.value);
    const right = counted(() => previous.value);
    last = counted(() => (left.value + right.value) / 2);
  }
  const seen: number[] = [];
  effect(() => {
    seen.push(last.value);
  });
  calculations = 0;

  const change = () => {
    count.value = 2;
  };
  // If each path sends its own message, the change needs 2 ** 40 of them and never ends. The time
  // limit only stops that case.
  runInNewContext('change()', { change }, { timeout: 5000 });
  await Promise.resolve();
  assert.deepEqual(seen, [1, 2]);
  assert.equal(calculations, 40 * 3);
});

test('an effect does not run when the result of its computed value is the same', async () => {
  const count = signal(1);
  const isPositive = computed(() => count.value > 0);
  let labels = 0;
  const label = computed(() => {
    labels += 1;
    return isPositive.value ? 'positive' : 'not positive';
  });
  const log: string[] = [];
  effect(() => {
    log.push(label.value);
    onCleanup(() => log.push('cleanup'));
  });

  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(log, ['positive'], 'the cleanup of the last run also waits');
  assert.equal(labels, 1, 'a computed value does not calculate again for the same value');

  count.value = -1;
  await Promise.resolve();
  assert.deepEqual(log, ['positive', 'cleanup', 'not positive']);
});

test('a computed value that keeps its result costs the same with 10 and with 1,000 effects', (t) => {
  const countComparisons = (effects: number) => {
    const count = signal(1);
    const isPositive = computed(() => count.value > 0);
    let runs = 0;
    for (let index = 0; index < effects; index += 1) {
      effect(() => {
        isPositive.value;
        runs += 1;
      });
    }
    const compare = t.mock.method(Object, 'is');
    count.value = 2;
    runEffects();
    const comparisons = compare.mock.callCount();
    compare.mock.restore();
    assert.equal(runs, effects, 'no effect runs again');

    count.value = -1;
    runEffects();
    assert.equal(runs, 2 * effects, 'each effect runs after a new result');
    return comparisons;
  };
  assert.equal(countComparisons(1000), countComparisons(10));
});

test('an effect does not keep an old result when others change the source in the same batch', () => {
  const count = signal(0);
  const isStarted = signal(false);
  const isLarge = computed(() => count.value > 1);
  const seen: boolean[] = [];
  // It gets the new result, then gives the source its old value again.
  effect(() => {
    seen[0] = isLarge.value;
    if (untracked(() => count.value) === 2) count.value = 0;
  });
  // It is thus correct with the old result, and does not run.
  effect(() => {
    seen[1] = isLarge.value;
  });
  // It runs later in the same batch, and the result changes one more time.
  effect(() => {
    if (isStarted.value) count.value = 3;
  });
  count.value = 2;
  isStarted.value = true;
  runEffects();
  runEffects();
  assert.deepEqual(seen, [true, true]);
});

test('many effects that do not need a computed value anymore do not start its calculation', () => {
  const show = signal(true);
  const count = signal(1);
  let calculations = 0;
  const double = computed(() => {
    calculations += 1;
    return count.value * 2;
  });
  const seen: (number | string)[] = [];
  for (let index = 0; index < 3; index += 1) {
    effect(() => {
      seen.push(show.value ? double.value : 'Hidden');
    });
  }
  seen.length = 0;
  count.value = 2;
  show.value = false;
  runEffects();
  assert.deepEqual(seen, ['Hidden', 'Hidden', 'Hidden']);
  assert.equal(calculations, 1);
});

test('an effect that starts between a change and its batch does not keep an old result', () => {
  const count = signal(1);
  const isPositive = computed(() => count.value > 0);
  const seen: string[] = [];
  const follow = (name: string) => {
    effect(() => {
      seen.push(`${name} ${isPositive.value}`);
    });
  };
  follow('a');
  follow('b');
  count.value = -1;
  follow('late');
  // The first two effects know this result already, but the last one does not.
  count.value = 1;
  seen.length = 0;
  runEffects();
  assert.deepEqual(seen, ['late true']);

  seen.length = 0;
  count.value = -1;
  runEffects();
  assert.deepEqual(seen, ['a false', 'b false', 'late false']);
});

test('one of many effects can change the source of the computed value that they follow', async () => {
  const count = signal(1);
  const double = computed(() => count.value * 2);
  const last: number[] = [];
  const follow = (index: number, limit: number) => {
    effect(() => {
      last[index] = double.value;
      if (count.value < limit) count.value += 1;
    });
  };
  follow(0, 0);
  follow(1, 5);
  follow(2, 0);
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(last, [10, 10, 10]);

  count.value = 2;
  await new Promise((resolve) => setTimeout(resolve));
  assert.equal(count.value, 5);
  assert.deepEqual(last, [10, 10, 10]);
});

test('one of many effects of a computed value can stop itself and the next one', () => {
  const count = signal(1);
  const double = computed(() => count.value * 2);
  const seen: string[] = [];
  const stops: (() => void)[] = [];
  const follow = (name: string, stopped: number[] = []) => {
    stops.push(
      effect(() => {
        seen.push(`${name} ${double.value}`);
        if (count.value === 2) for (const index of stopped) stops[index]?.();
      }),
    );
  };
  follow('a', [0, 1]);
  follow('b');
  follow('c');
  seen.length = 0;
  count.value = 2;
  runEffects();
  assert.deepEqual(seen, ['a 4', 'c 4']);

  seen.length = 0;
  count.value = 3;
  runEffects();
  assert.deepEqual(seen, ['c 6']);
});

test('the other effects of a computed value run after an error that stops the batch', () => {
  let reports = 0;
  globalThis.reportError = (error) => {
    reports += 1;
    throw error;
  };
  const count = signal(1);
  const double = computed(() => count.value * 2);
  const seen: number[] = [];
  effect(() => {
    if (double.value === 4) throw new Error('broken effect');
  });
  for (let index = 0; index < 2; index += 1) {
    effect(() => {
      seen.push(double.value);
    });
  }
  seen.length = 0;
  count.value = 2;
  assert.throws(runEffects, /broken effect/);
  assert.equal(reports, 1);
  assert.deepEqual(seen, []);
  runEffects();
  assert.deepEqual(seen, [4, 4]);
});

test('an effect gets the last value of a computed value that stops before the batch', () => {
  const count = signal(1);
  const scope = createScope();
  const seen: number[] = [];
  let follow = () => 0;
  scope.run(() => {
    const double = computed(() => count.value * 2);
    follow = () => double.value;
  });
  for (let index = 0; index < 2; index += 1) {
    effect(() => {
      seen[index] = follow();
    });
  }
  count.value = 2;
  count.value = 1;
  assert.equal(follow(), 2);
  scope.dispose();
  // No signal tells the stopped value about this change, but the effects wait for the batch already.
  count.value = 2;
  runEffects();
  assert.deepEqual(seen, [4, 4]);
});

test('an error in an effect of a stopped computed value does not start the effect again', () => {
  let reports = 0;
  globalThis.reportError = (error) => {
    reports += 1;
    throw error;
  };
  const count = signal(1);
  const scope = createScope();
  let follow = () => ({ count: 0 });
  scope.run(() => {
    // A new object is a new result at each read after the stop.
    const copy = computed(() => ({ count: count.value }));
    follow = () => copy.value;
  });
  effect(() => {
    if (follow().count === 2) throw new Error('broken effect');
  });
  let last = 0;
  effect(() => {
    last = follow().count;
  });
  count.value = 2;
  scope.dispose();
  assert.throws(runEffects, /broken effect/);
  runEffects();
  runEffects();
  assert.equal(reports, 1);
  assert.equal(last, 2);
});

test('an effect of many that changes the source, but not the result, does not run again', () => {
  const count = signal(1);
  const isPositive = computed(() => count.value > 0);
  let runs = 0;
  effect(() => {
    isPositive.value;
  });
  effect(() => {
    runs += 1;
    if (isPositive.value) untracked(() => (count.value += 1));
  });
  runEffects();
  assert.equal(runs, 1);
  assert.equal(count.value, 2);
});

test('an outer effect stops its inner effect before that one reads a value that is gone', () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  for (const hasEarlierEffect of [false, true]) {
    const source = signal<{ name: string } | null>({ name: 'Luke' });
    const user = computed(() => source.value);
    const isKnown = computed(() => user.value !== null);
    const names: string[] = [];
    if (hasEarlierEffect) {
      effect(() => {
        user.value;
      });
    }
    effect(() => {
      if (!isKnown.value) return;
      effect(() => {
        names.push((user.value as { name: string }).name);
      });
    });
    source.value = null;
    runEffects();
    source.value = { name: 'Leia' };
    runEffects();
    assert.deepEqual(names, ['Luke', 'Leia']);
  }
  assert.deepEqual(reported, []);
});

test('an endless loop stops when many effects of a computed value change its source', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const count = signal(0);
  const others = [signal(0), signal(0)];
  const double = computed(() => count.value * 2);
  let runs = 0;
  for (let index = 0; index < 3; index += 1) {
    let ownRuns = 0;
    effect(() => {
      runs += 1;
      ownRuns += 1;
      // A different first signal in each run, so that the link to the computed value is always new.
      others[ownRuns % 2]?.value;
      double.value;
      // The limit of 5,000 is for the test only. Without it, a missing guard blocks the test.
      if (runs < 5000) count.value += 1;
    });
  }
  await new Promise((resolve) => setTimeout(resolve));
  assert.ok(runs < 5000, `the guard stops the loop, but the effects ran ${runs} times`);
  assert.ok(reported.length > 0);
  for (const error of reported) assert.match(String(error), /loop/i);
});

test('an effect does not run when a signal gets its old value again in the same task', async () => {
  const count = signal(1);
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });
  count.value = 2;
  count.value = 1;
  await Promise.resolve();
  assert.deepEqual(seen, [1]);
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, [1, 2]);
});

test('a computed value does not calculate when a signal gets its old value again', () => {
  const first = signal(1);
  const second = signal(10);
  let calculations = 0;
  const sum = computed(() => {
    calculations += 1;
    return first.value + second.value;
  });
  assert.equal(sum.value, 11);
  second.value = 20;
  second.value = 10;
  assert.equal(sum.value, 11);
  assert.equal(calculations, 1);

  first.value = 2;
  second.value = 20;
  second.value = 10;
  assert.equal(sum.value, 12, 'the last change is not the only one that counts');
  assert.equal(calculations, 2);
});

test('an effect that got -0 after 0 does not run when the signal gets -0 again', async () => {
  const count = signal(0);
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });
  count.value = -0;
  await Promise.resolve();
  count.value = 1;
  count.value = -0;
  await Promise.resolve();
  assert.deepEqual(seen, [0, -0]);
});

test('an effect does not run when its computed value gives a signal its old value again', async () => {
  const count = signal(10);
  const limited = computed(() => {
    if (count.value > 10) count.value = 10;
    return count.value;
  });
  const limitedFirst = signal(false);
  const seen: string[] = [];
  effect(() => {
    // The first run reads the signal first, so a change comes to the effect before the computed value.
    if (!limitedFirst.value) void count.value;
    seen.push(`${limited.value} ${count.value}`);
  });
  limitedFirst.value = true;
  await Promise.resolve();
  count.value = 50;
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(seen, ['10 10', '10 10']);
});

test('an effect that changes a signal before its reads, and does not read it, runs one time', async () => {
  const items = signal(1);
  const copy = signal(0);
  const seen: string[] = [];
  effect(() => {
    const isFirst = seen.length === 0;
    if (!isFirst) copy.value = seen.length;
    seen.push(isFirst ? `${items.value} ${copy.value}` : `${items.value}`);
  });
  items.value = 2;
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(seen, ['1 0', '2'], 'the effect does not follow the copy');
  items.value = 3;
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(seen, ['1 0', '2', '3']);
});

test('an effect that changes its own signal and then reads a computed value runs again', async () => {
  const count = signal(1);
  const label = computed(() => 'count');
  const seen: string[] = [];
  effect(() => {
    const before = count.value;
    if (before === 1) count.value = 2;
    seen.push(`${label.value} ${before}`);
  });
  count.value = 1;
  await Promise.resolve();
  assert.deepEqual(seen, ['count 1', 'count 1'], 'the value changed during the first run');
});

test('a reader of 1,000 signals compares only the one that changed', (t) => {
  const signals = Array.from({ length: 1000 }, () => signal(0));
  const sum = computed(() => signals.reduce((total, one) => total + one.value, 0));
  assert.equal(sum.value, 0);

  const compare = t.mock.method(Object, 'is');
  (signals.at(-1) as { value: number }).value = 5;
  const result = sum.value;
  const comparisons = compare.mock.callCount();
  compare.mock.restore();
  assert.equal(result, 5);
  assert.equal(comparisons, 2, 'one for the change, and one for the check of the reader');
});

test('a computed value does not keep a signal in memory that it changed and does not read again', async () => {
  setFlagsFromString('--expose-gc');
  const collectGarbage: () => void = runInNewContext('gc');
  const count = signal(1);

  function startValue() {
    const old: { signal?: { value: object } } = { signal: signal({}) };
    const copy = computed(() => {
      // The change comes before the first read of the run.
      if (untracked(() => count.value) === 1) void old.signal?.value;
      else if (old.signal) old.signal.value = {};
      return count.value;
    });
    assert.equal(copy.value, 1);
    count.value = 2;
    assert.equal(copy.value, 2);
    const reference = new WeakRef(old.signal as object);
    old.signal = undefined;
    return { copy, reference };
  }
  const { copy, reference } = startValue();
  await new Promise((resolve) => setTimeout(resolve));
  collectGarbage();

  assert.equal(reference.deref(), undefined);
  assert.equal(copy.value, 2, 'the computed value itself is still in use');
});

test('an effect calculates only the computed values that its next run needs', async () => {
  const show = signal(true);
  const count = signal(1);
  let calculations = 0;
  const double = computed(() => {
    calculations += 1;
    return count.value * 2;
  });
  const seen: (number | string)[] = [];
  effect(() => {
    seen.push(show.value ? double.value : 'Hidden');
  });
  count.value = 2;
  show.value = false;
  await Promise.resolve();
  assert.deepEqual(seen, [2, 'Hidden']);
  assert.equal(calculations, 1);
});

test('an effect follows the signals of its last run when the sequence of the reads changes', async () => {
  const names = ['a', 'b', 'c'] as const;
  const signals = { a: signal(0), b: signal(0), c: signal(0) };
  const sequence = signal('abc');
  let runs = 0;
  effect(() => {
    runs += 1;
    for (const name of sequence.value) void signals[name as 'a'].value;
  });
  // A second reader of the same signals must keep its place.
  let otherRuns = 0;
  effect(() => {
    otherRuns += 1;
    for (const name of names) void signals[name].value;
  });

  for (const next of ['cba', 'b', 'aabba', 'bc', '', 'cabac', 'ab', 'ba', 'c', 'abc']) {
    sequence.value = next;
    await Promise.resolve();
    for (const name of names) {
      runs = otherRuns = 0;
      signals[name].value += 1;
      await Promise.resolve();
      assert.equal(runs, next.includes(name) ? 1 : 0, `sequence "${next}", change of ${name}`);
      assert.equal(otherRuns, 1);
    }
  }
});

test('a repeated read around a computed value does not keep an extra place in the list of readers', async () => {
  const start = signal(0);
  const count = signal(0);
  const last = signal(0);
  const copy = computed(() => count.value);
  const log: string[] = [];
  effect(() => {
    void start.value;
    void count.value;
    // Its first calculation hides that this effect read the signal already.
    void copy.value;
    void count.value;
    void last.value;
    log.push('first');
  });
  effect(() => {
    void last.value;
    log.push('second');
  });
  start.value = 1;
  await Promise.resolve();
  log.length = 0;
  last.value = 1;
  await Promise.resolve();
  // The second run removed the extra link of the first one, and followed the last signal again.
  assert.deepEqual(log, ['second', 'first']);
});

test('a computed value that changes its own source still tells its readers about a later change', async () => {
  const count = signal(1);
  const limited = computed(() => {
    if (count.value > 10) count.value = 10;
    return count.value;
  });
  count.value = 50;
  const seen: number[] = [];
  effect(() => {
    seen.push(limited.value);
  });
  count.value = 3;
  await Promise.resolve();
  assert.deepEqual(seen, [10, 3]);
});

test('a computed value that reads itself is an error', () => {
  const values: { readonly value: number }[] = [];
  values.push(computed(() => (values[0]?.value ?? 0) + 1));
  assert.throws(() => values[0]?.value, /reads itself/);
});

test('an effect does not run after a computed value that it follows stops it', async () => {
  const count = signal(1);
  let stop = () => {};
  const limited = computed(() => {
    if (count.value === 2) stop();
    return count.value;
  });
  const seen: number[] = [];
  stop = effect(() => {
    seen.push(limited.value);
  });
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, [1]);
});

test('an effect does not run after a computed value stops it, also when it read the signal later', async () => {
  const count = signal(1);
  let stop = () => {};
  const limited = computed(() => {
    if (count.value === 2) stop();
    return 1;
  });
  const limitedFirst = signal(false);
  const seen: string[] = [];
  stop = effect(() => {
    // The first run reads the signal first, so a change comes to the effect before the computed value.
    if (!limitedFirst.value) void count.value;
    seen.push(`${limited.value} ${count.value}`);
  });
  limitedFirst.value = true;
  await Promise.resolve();
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, ['1 1', '1 1']);
});

test('an effect that changes its own signal runs again, also when other code sets the old value', async () => {
  const count = signal(1);
  let shown = 0;
  effect(() => {
    if (count.value === 1) count.value = 2;
    shown = count.value;
  });
  count.value = 1;
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual([count.value, shown], [2, 2]);
});

test('a computed value that changes its own source calculates again when other code sets the old value', () => {
  const count = signal(20);
  const limited = computed(() => {
    if (count.value > 10) count.value = 10;
    return count.value;
  });
  assert.equal(limited.value, 10);
  count.value = 20;
  assert.equal(limited.value, 10);
  assert.equal(count.value, 10, 'it corrects the source again');
});

test('the work in a computed value stops before the next calculation, and with its scope', async () => {
  const count = signal(1);
  const log: string[] = [];
  const scope = createScope();
  scope.run(() => {
    const double = computed(() => {
      const value = count.value;
      onCleanup(() => log.push(`cleanup ${value}`));
      return value * 2;
    });
    effect(() => {
      log.push(`run ${double.value}`);
    });
  });
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(log, ['run 2', 'cleanup 1', 'run 4']);
  scope.dispose();
  assert.deepEqual(log, ['run 2', 'cleanup 1', 'run 4', 'cleanup 2']);
});

test('a batch that an error stops does not block the other effects', async () => {
  globalThis.reportError = () => {};
  const count = signal(1);
  effect(() => {
    if (count.value === 2) throw new Error('broken effect');
  });
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });
  count.value = 2;
  globalThis.reportError = (error) => {
    throw error;
  };
  assert.throws(runEffects, /broken effect/);
  globalThis.reportError = () => {};

  count.value = 3;
  await Promise.resolve();
  assert.deepEqual(seen, [1, 3]);
});

test('the first read of a chain can calculate 1,000 computed values', () => {
  const count = signal(0);
  let last: { readonly value: number } = count;
  for (let i = 0; i < 1000; i++) {
    const previous = last;
    last = computed(() => previous.value + 1);
  }
  assert.equal(last.value, 1000);
});

test('a chain that is too deep for the call stack gives an error for each change', () => {
  const count = signal(0);
  let last: { readonly value: number } = count;
  for (let i = 0; i < 50_000; i++) {
    const previous = last;
    last = computed(() => previous.value + 1);
    // From the start of the chain, so that these reads are not deep.
    void last.value;
  }
  for (const next of [1, 2]) {
    assert.throws(() => {
      count.value = next;
    }, RangeError);
  }
});

test('a computed value that throws keeps its error until a source changes', async () => {
  globalThis.reportError = () => {};
  const count = signal(1);
  let calculations = 0;
  const first = computed(() => {
    calculations += 1;
    if (count.value === 2) throw new Error('broken calculation');
    return count.value;
  });
  const second = computed(() => first.value);
  const seen: number[] = [];
  effect(() => {
    seen.push(second.value);
  });
  calculations = 0;
  count.value = 2;
  await Promise.resolve();
  assert.throws(() => second.value, /broken calculation/);
  assert.equal(calculations, 1);
  count.value = 3;
  await Promise.resolve();
  assert.deepEqual(seen, [1, 3]);
});

test('an effect that stops another one does not follow the signals of its cleanup', async () => {
  const start = signal(false);
  const other = signal(1);
  const stopOther = effect(() => {
    onCleanup(() => void other.value);
  });
  let runs = 0;
  effect(() => {
    runs += 1;
    if (start.value) stopOther();
  });
  start.value = true;
  await Promise.resolve();
  runs = 0;
  other.value = 2;
  await Promise.resolve();
  assert.equal(runs, 0);
});

test('the effects after an error that stops a batch run in the next batch', async () => {
  globalThis.reportError = () => {};
  const count = signal(1);
  const other = signal(1);
  const double = computed(() => count.value * 2);
  effect(() => {
    if (count.value === 1) return;
    other.value = count.value;
    throw new Error('broken effect');
  });
  const seen: string[] = [];
  effect(() => {
    seen.push(`other ${other.value}`);
  });
  effect(() => {
    seen.push(`double ${double.value}`);
  });
  seen.length = 0;
  count.value = 2;
  globalThis.reportError = (error) => {
    throw error;
  };
  assert.throws(runEffects, /broken effect/);
  globalThis.reportError = () => {};

  await Promise.resolve();
  assert.deepEqual(seen.sort(), ['double 4', 'other 2']);
  count.value = 3;
  // Two batches: the first effect changes `other`.
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(seen.sort(), ['double 4', 'double 6', 'other 2', 'other 3']);
});

test('an effect that changes a signal before it reads it is not an endless loop', async () => {
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const items = signal([1, 2, 3]);
  const odd = signal<number[]>([]);
  let runs = 0;
  effect(() => {
    runs += 1;
    odd.value = items.value.filter((item) => item % 2 === 1);
    void odd.value.length;
  });
  items.value = [3, 4, 5];
  await new Promise((resolve) => setTimeout(resolve));
  assert.deepEqual(reported, []);
  assert.deepEqual(odd.value, [3, 5]);
  assert.equal(runs, 2);
});

test('a computed value that read itself works again after a change', async () => {
  const count = signal(0);
  const values: { readonly value: number }[] = [];
  const first = computed(() => (count.value === 0 ? (values[0]?.value ?? 0) : count.value));
  values.push(computed(() => first.value));
  assert.throws(() => first.value, /reads itself/);
  const seen: number[] = [];
  effect(() => {
    seen.push(count.value);
  });

  count.value = 1;
  await Promise.resolve();
  assert.equal(first.value, 1);
  assert.equal(values[0]?.value, 1);
  assert.deepEqual(seen, [0, 1], 'the other readers get the change');
});

test('an effect does not run after its own cleanup stops it', async () => {
  const count = signal(1);
  const seen: number[] = [];
  const stop = effect(() => {
    seen.push(count.value);
    onCleanup(() => stop());
  });
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, [1]);
});

test('untracked gives the result, and the effect does not follow the signals in it', async () => {
  const draft = signal('a');
  const user = signal('Ada');
  const seen: string[] = [];
  effect(() => {
    seen.push(`${untracked(() => user.value)} ${draft.value}`);
  });

  user.value = 'Bo';
  await Promise.resolve();
  assert.deepEqual(seen, ['Ada a'], 'the untracked signal does not start the effect');
  draft.value = 'b';
  await Promise.resolve();
  assert.deepEqual(seen, ['Ada a', 'Bo b'], 'the effect follows the read after untracked');
});

test('a computed value does not follow the signals in untracked', () => {
  const price = signal(2);
  const count = signal(3);
  const total = computed(() => price.value * untracked(() => count.value));
  assert.equal(total.value, 6);
  count.value = 4;
  assert.equal(total.value, 6);
  price.value = 5;
  assert.equal(total.value, 20);
});

test('an error in untracked goes to its caller, and the effect continues to follow signals', async () => {
  const count = signal(1);
  const failure = new Error('broken read');
  const seen: unknown[] = [];
  effect(() => {
    try {
      untracked(() => {
        throw failure;
      });
    } catch (error) {
      seen.push(error);
    }
    seen.push(count.value);
  });
  count.value = 2;
  await Promise.resolve();
  assert.deepEqual(seen, [failure, 1, failure, 2]);
});

test('the work in untracked still belongs to the effect around it', async () => {
  const outer = signal('a');
  const inner = signal(1);
  const log: string[] = [];
  const stop = effect(() => {
    const name = outer.value;
    untracked(() => {
      onCleanup(() => log.push(`cleanup ${name}`));
      effect(() => {
        log.push(`${name}${inner.value}`);
      });
    });
  });
  outer.value = 'b';
  await Promise.resolve();
  inner.value = 2;
  await Promise.resolve();
  assert.deepEqual(log, ['a1', 'cleanup a', 'b1', 'b2'], 'the inner effect of run a stopped');
  stop();
  inner.value = 3;
  await Promise.resolve();
  assert.deepEqual(log, ['a1', 'cleanup a', 'b1', 'b2', 'cleanup b']);
});
