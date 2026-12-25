import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { define } from './define.ts';
import { each } from './each.ts';
import { flush } from './flush.ts';
import { onCleanup } from './scope.ts';
import { readFromParent, shareWithChildren, type Token } from './shared-values.ts';
import { effect, signal } from './signals.ts';
import { page, throwReportedErrors } from './testing/dom.ts';

let reported: unknown[] = [];
beforeEach(() => {
  reported = [];
  globalThis.reportError = (error) => reported.push(error);
});

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

const nameToken: Token<string> = Symbol('name');

/** Define `tag`: it shares the text of its attribute `data-name`. */
const defineParent = (tag: string) =>
  define(tag, ({ host }) => {
    shareWithChildren(host, nameToken, () => host.dataset.name ?? '');
  });

/** Define `tag` and return the signals that its setups got. */
function defineChild(tag: string) {
  const signals: { readonly value: string | undefined }[] = [];
  define(tag, ({ host }) => {
    signals.push(readFromParent(host, nameToken));
  });
  return signals;
}

test('a child gets the value of its parent in its setup', () => {
  const seen: (string | undefined)[] = [];
  defineParent('first-parent');
  define('first-child', ({ host }) => {
    seen.push(readFromParent(host, nameToken).value);
  });
  page('<first-parent data-name="Ada"><p><first-child></first-child></p></first-parent>');
  flush();
  assert.deepEqual(seen, ['Ada']);
});

test('the value is undefined without a parent, and code cannot write the signal', () => {
  const signals = defineChild('lonely-child');
  page('<lonely-child></lonely-child>');
  flush();
  const [name] = signals as { value: string | undefined }[];
  assert.ok(name);
  assert.equal(name.value, undefined);
  assert.throws(() => {
    name.value = 'Ada';
  }, TypeError);
});

test('the child follows the signals that the function of the parent reads', () => {
  const name = signal('Ada');
  define('changing-parent', ({ host }) => {
    shareWithChildren(host, nameToken, () => name.value);
  });
  const signals = defineChild('changing-child');
  page('<changing-parent><changing-child></changing-child></changing-parent>');
  flush();
  name.value = 'Grace';
  assert.equal(signals[0]?.value, 'Grace');
});

test('a child that starts before its parent gets the value later, and runs its effect one time', async () => {
  const seen: (string | undefined)[] = [];
  define('early-child', ({ host }) => {
    const name = readFromParent(host, nameToken);
    effect(() => {
      seen.push(name.value);
    });
  });
  page('<late-parent data-name="Ada"><early-child></early-child></late-parent>');
  await nextTask();
  assert.deepEqual(seen, [undefined]);
  defineParent('late-parent');
  await nextTask();
  assert.deepEqual(seen, [undefined, 'Ada']);
});

test('the nearest parent wins, also when it starts last', () => {
  const signals = defineChild('nested-child');
  page(`
    <outer-parent data-name="outer">
      <nested-child></nested-child>
      <inner-parent data-name="inner"><nested-child></nested-child></inner-parent>
    </outer-parent>`);
  const values = () => signals.map(({ value }) => value);
  flush();
  assert.deepEqual(values(), [undefined, undefined]);
  defineParent('outer-parent');
  flush();
  assert.deepEqual(values(), ['outer', 'outer']);
  defineParent('inner-parent');
  flush();
  assert.deepEqual(values(), ['outer', 'inner']);
});

test('two tokens with the same text are two shared values', () => {
  const other: Token<string> = Symbol('name');
  const seen: (string | undefined)[] = [];
  define('two-tokens', ({ host }) => {
    shareWithChildren(host, nameToken, () => 'one');
    shareWithChildren(host, other, () => 'two');
  });
  define('other-token', ({ host }) => {
    shareWithChildren(host, other, () => 'three');
  });
  define('token-reader', ({ host }) => {
    seen.push(readFromParent(host, nameToken).value, readFromParent(host, other).value);
  });
  page('<two-tokens><other-token><token-reader></token-reader></other-token></two-tokens>');
  flush();
  assert.deepEqual(seen, ['one', 'three']);
});

test('a component can read the value of its parent and provide a different one', () => {
  define('name-path', ({ host }) => {
    const outer = readFromParent(host, nameToken);
    shareWithChildren(host, nameToken, () => `${outer.value ?? ''}/${host.dataset.name}`);
  });
  const signals = defineChild('path-reader');
  page(
    '<name-path data-name="a"><name-path data-name="b"><path-reader></path-reader></name-path></name-path>',
  );
  flush();
  assert.equal(signals[0]?.value, '/a/b');
});

test('code outside a component can provide a value for the full page', () => {
  const pageToken: Token<number> = Symbol('page');
  shareWithChildren(document.body, pageToken, () => 1);
  assert.equal(readFromParent(page('<p></p>'), pageToken).value, 1);
});

test('the same token two times on one element is an error', () => {
  const element = page('<p title="One"></p>');
  shareWithChildren(element, nameToken, () => 'one');
  assert.throws(() => shareWithChildren(element, nameToken, () => 'two'), {
    message: '<p title="One"></p> shares Symbol(name) two times',
  });
});

test('a child that moves in one task keeps its signal, which gets the value of the new parent', async () => {
  defineParent('left-parent');
  const signals = defineChild('moving-child');
  const root = page(`
    <main>
      <left-parent data-name="one"><section><moving-child></moving-child></section></left-parent>
      <left-parent data-name="two"></left-parent>
    </main>`);
  const [, second] = root.children;
  const section = root.querySelector('section') as HTMLElement;
  const values = () => signals.map(({ value }) => value);
  flush();
  assert.deepEqual(values(), ['one']);

  second?.append(section);
  await nextTask();
  assert.deepEqual(values(), ['two']);

  root.append(section);
  flush();
  assert.deepEqual(values(), [undefined]);
});

test('a row follows a move of its component', () => {
  defineParent('list-parent');
  const signals: { readonly value: string | undefined }[] = [];
  define('row-reader', ({ get }) => {
    each(
      get('ul'),
      () => ['a'],
      (item) => item,
      ({ host }) => {
        signals.push(readFromParent(host, nameToken));
      },
    );
  });
  const root = page(`
    <main>
      <list-parent data-name="one">
        <row-reader><ul><template><li></li></template></ul></row-reader>
      </list-parent>
      <list-parent data-name="two"></list-parent>
    </main>`);
  flush();
  assert.equal(signals[0]?.value, 'one');
  root.lastElementChild?.append(root.querySelector('row-reader') as HTMLElement);
  flush();
  assert.equal(signals.length, 1);
  assert.equal(signals[0]?.value, 'two');
});

test('when the setup of the parent throws an error, the next parent wins and no effect sees its value', async () => {
  const seen: (string | undefined)[] = [];
  define('orphan-child', ({ host }) => {
    const name = readFromParent(host, nameToken);
    effect(() => {
      seen.push(name.value);
    });
  });
  page(
    '<safe-parent data-name="safe"><broken-parent><orphan-child></orphan-child></broken-parent></safe-parent>',
  );
  defineParent('safe-parent');
  await nextTask();
  define('broken-parent', ({ host }) => {
    shareWithChildren(host, nameToken, () => 'broken');
    throw new Error('No');
  });
  await nextTask();
  assert.equal(reported.length, 1);
  assert.deepEqual(seen, ['safe']);
});

test('when a parent stops providing, the next parent outside wins', () => {
  const outer = page('<div><section><p></p></section></div>');
  const inner = outer.firstElementChild as HTMLElement;
  const shares = signal(true);
  shareWithChildren(outer, nameToken, () => 'outer');
  const stop = effect(() => {
    if (shares.value) shareWithChildren(inner, nameToken, () => 'inner');
  });
  const name = readFromParent(inner.firstElementChild as HTMLElement, nameToken);
  assert.equal(name.value, 'inner');
  shares.value = false;
  flush();
  assert.equal(name.value, 'outer');
  stop();
});

test('when a parent stops providing and there is no other, the value is undefined', () => {
  const element = page('<div><p></p></div>');
  const shares = signal(true);
  const stop = effect(() => {
    if (shares.value) shareWithChildren(element, nameToken, () => 'Ada');
  });
  const name = readFromParent(element.firstElementChild as HTMLElement, nameToken);
  assert.equal(name.value, 'Ada');
  shares.value = false;
  flush();
  assert.equal(name.value, undefined);
  stop();
});

test('a child that leaves the page with its parent can use the value in its cleanup', () => {
  const list: Token<Set<string>> = Symbol('list');
  const names = new Set<string>();
  const seen: unknown[] = [];
  define('set-parent', ({ host }) => {
    shareWithChildren(host, list, () => names);
  });
  define('set-child', ({ host }) => {
    const parent = readFromParent(host, list);
    effect(() => {
      seen.push(parent.value);
    });
    parent.value?.add('child');
    onCleanup(() => parent.value?.delete('child'));
  });
  const root = page('<set-parent><set-child></set-child></set-parent>');
  flush();
  assert.equal(names.size, 1);
  root.remove();
  flush();
  assert.equal(names.size, 0);
  assert.ok(seen.length === 1 && seen[0] === names, 'the effect runs one time');
});

test('each cleanup of a child gets the same object, also when the parent makes it in its function', () => {
  const list: Token<object> = Symbol('list');
  const seen: unknown[] = [];
  let calls = 0;
  define('making-parent', ({ host }) => {
    shareWithChildren(host, list, () => ({ call: ++calls }));
  });
  define('using-child', ({ host }) => {
    onCleanup(() => seen.push(parent.value));
    const parent = readFromParent(host, list);
    seen.push(parent.value);
    onCleanup(() => seen.push(parent.value));
  });
  const root = page('<making-parent><using-child></using-child></making-parent>');
  flush();
  root.remove();
  flush();
  assert.deepEqual(seen, [{ call: 1 }, { call: 1 }, { call: 1 }]);
});

test('a provided value stops following its signals after its parent leaves the page', () => {
  const name = signal('Ada');
  let calls = 0;
  define('stopping-parent', ({ host }) => {
    shareWithChildren(host, nameToken, () => {
      onCleanup(() => calls++);
      return name.value;
    });
  });
  const signals = defineChild('stopping-reader');
  const root = page('<stopping-parent><stopping-reader></stopping-reader></stopping-parent>');
  flush();
  assert.equal(signals[0]?.value, 'Ada');
  root.remove();
  flush();
  assert.equal(calls, 1);
});

test('a child in a row that goes away can use the value of the row in its cleanup', async () => {
  const items = signal(['a']);
  const seen: (string | undefined)[] = [];
  define('row-child', ({ host }) => {
    const name = readFromParent(host, nameToken);
    effect(() => {
      seen.push(name.value);
    });
    onCleanup(() => seen.push(`cleanup ${name.value}`));
  });
  define('row-parent', ({ get }) => {
    each(
      get('ul'),
      () => items.value,
      (item) => item,
      ({ host }, item) => shareWithChildren(host, nameToken, () => item.value),
    );
  });
  page('<row-parent><ul><template><li><row-child></row-child></li></template></ul></row-parent>');
  await nextTask();
  items.value = [];
  await nextTask();
  assert.deepEqual(seen, ['a', 'cleanup a']);
});

test('a child that returns in a later task gets a new signal', () => {
  defineParent('return-parent');
  const signals = defineChild('return-child');
  const root = page(`
    <main>
      <return-parent data-name="one"><return-child></return-child></return-parent>
      <return-parent data-name="two"></return-parent>
    </main>`);
  const child = root.querySelector('return-child') as HTMLElement;
  const values = () => signals.map(({ value }) => value);
  flush();
  child.remove();
  flush();
  assert.deepEqual(values(), ['one']);
  root.lastElementChild?.append(child);
  flush();
  assert.deepEqual(values(), ['one', 'two']);
});

test('an effect that moves its component again and again stops with one error', async () => {
  defineParent('loop-parent');
  let runs = 0;
  let name: { readonly value: string | undefined } | undefined;
  define('loop-child', ({ host }) => {
    const other = readFromParent(host, nameToken);
    const current = readFromParent(host, nameToken);
    name = current;
    effect(() => {
      runs++;
      const next = current.value === 'one' && other.value ? 'two' : 'one';
      if (runs < 1000) document.querySelector(`[data-name="${next}"]`)?.append(host);
    });
  });
  page(`
    <main>
      <loop-parent data-name="one"><loop-child></loop-child></loop-parent>
      <loop-parent data-name="two"></loop-parent>
    </main>`);
  await nextTask();
  assert.equal(reported.length, 1);
  assert.match(String(reported[0]), /Endless loop: this change came/);
  assert.ok(runs < 100);

  // The next batch of components corrects the value.
  const parent = document.querySelector('loop-child')?.parentElement;
  defineChild('loop-end');
  document.body.append(document.createElement('loop-end'));
  runs = 1000;
  await nextTask();
  assert.equal(name?.value, parent?.dataset.name);
});

test('a loop of moves also stops when the error handler throws', () => {
  throwReportedErrors();
  defineParent('throw-parent');
  let runs = 0;
  define('throw-child', ({ host }) => {
    const name = readFromParent(host, nameToken);
    effect(() => {
      runs++;
      const next = name.value === 'one' ? 'two' : 'one';
      if (runs < 1000) document.querySelector(`[data-name="${next}"]`)?.append(host);
    });
  });
  page(`
    <main>
      <throw-parent data-name="one"><throw-child></throw-child></throw-parent>
      <throw-parent data-name="two"></throw-parent>
    </main>`);
  assert.throws(flush, /Endless loop/);
  flush();
  assert.ok(runs < 100);
});
