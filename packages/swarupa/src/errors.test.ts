import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bindInput } from './bind-input.ts';
import { define } from './define.ts';
import { each } from './each.ts';
import { flush } from './flush.ts';
import { onCleanup } from './scope.ts';
import { readFromParent, shareWithChildren, type Token } from './shared-values.ts';
import { effect, signal } from './signals.ts';
import { page, throwReportedErrors } from './testing/dom.ts';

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

test('all cleanups run after an error in a setup, also when reportError() throws', () => {
  const log: string[] = [];
  define('undone-card', () => {
    onCleanup(() => log.push('first'));
    onCleanup(() => {
      log.push('second');
      throw new Error('broken cleanup');
    });
    onCleanup(() => log.push('third'));
    throw new Error('broken setup');
  });
  const element = page('<undone-card></undone-card>');
  throwReportedErrors();
  assert.throws(flush, /broken setup/);
  assert.deepEqual(log, ['third', 'second', 'first']);

  element.remove();
  flush();
  assert.deepEqual(log, ['third', 'second', 'first'], 'each cleanup runs one time');
});

test('all cleanups run after an error in a cleanup, also when reportError() throws', () => {
  const log: string[] = [];
  define('torn-card', () => {
    onCleanup(() => log.push('first'));
    for (const name of ['second', 'third']) {
      onCleanup(() => {
        log.push(name);
        throw new Error(`broken ${name}`);
      });
    }
  });
  const element = page('<torn-card></torn-card>');
  flush();
  element.remove();
  throwReportedErrors();
  assert.throws(flush, /broken third/, 'the caller gets the first error');
  assert.deepEqual(log, ['third', 'second', 'first']);

  flush();
  assert.deepEqual(log, ['third', 'second', 'first'], 'each cleanup runs one time');
});

test('an effect stops after an error in the setup, also when reportError() throws', () => {
  const count = signal(1);
  const seen: number[] = [];
  define('halfway-card', () => {
    effect(() => {
      seen.push(count.value);
    });
    throw new Error('broken setup');
  });
  page('<halfway-card></halfway-card>');
  throwReportedErrors();
  assert.throws(flush, /broken setup/);

  count.value = 2;
  flush();
  assert.deepEqual(seen, [1]);
});

test('an effect stops after an error in its cleanup, also when reportError() throws', () => {
  const count = signal(1);
  const seen: number[] = [];
  define('watching-card', () => {
    effect(() => {
      seen.push(count.value);
      onCleanup(() => {
        throw new Error('broken cleanup');
      });
    });
  });
  const element = page('<watching-card></watching-card>');
  flush();
  element.remove();
  throwReportedErrors();
  assert.throws(flush, /broken cleanup/);

  count.value = 2;
  flush();
  assert.deepEqual(seen, [1]);
});

/** Define `tag`: a list with a row for each of `ids`. `setup` runs for each row. */
function defineList(tag: string, ids: string[], setup: (id: string) => void) {
  define(tag, ({ get }) => {
    each(
      get('ul'),
      () => ids,
      (id) => id,
      ({ host }) => setup(host.dataset.key ?? ''),
    );
  });
  return page(`<${tag}><ul><template><li></li></template></ul></${tag}>`);
}

test('the rows stop after an error in the setup of a row, also when reportError() throws', () => {
  const log: string[] = [];
  defineList('broken-list', ['one', 'two', 'three'], (id) => {
    onCleanup(() => log.push(id));
    if (id === 'three') throw new Error('broken row');
  });
  throwReportedErrors();
  assert.throws(flush, /broken row/);
  assert.deepEqual(log, ['three', 'one', 'two']);
});

test('all rows stop after an error in the cleanup of a row, also when reportError() throws', () => {
  const log: string[] = [];
  const element = defineList('torn-list', ['one', 'two', 'three'], (id) => {
    onCleanup(() => {
      log.push(id);
      if (id !== 'three') throw new Error(`broken ${id}`);
    });
  });
  flush();
  element.remove();
  throwReportedErrors();
  assert.throws(flush, /broken one/, 'the caller gets the first error');
  assert.deepEqual(log, ['one', 'two', 'three']);
});

/** Show a list whose items can change. Each step in `failingSteps`, such as "one stops", fails. */
function showChangingList(tag: string, ...failingSteps: string[]) {
  const ids = signal(['one', 'two', 'three']);
  // One time only, so that no error comes when the next test replaces the page.
  const failing = new Set(failingSteps);
  const log: string[] = [];
  const step = (name: string) => {
    log.push(name);
    if (failing.delete(name)) throw new Error(`broken: ${name}`);
  };
  define(tag, ({ get }) => {
    each(
      get('ul'),
      () => ids.value,
      (id) => id,
      (_row, { value: id }) => {
        onCleanup(() => step(`${id} stops`));
        step(`${id} starts`);
      },
    );
  });
  const element = page(`<${tag}><ul><template><li></li></template></ul></${tag}>`);
  flush();
  log.length = 0;
  const keys = () => [...element.querySelectorAll('li')].map((row) => row.dataset.key);
  return { ids, log, keys };
}

test('a row starts again after an error in its cleanup, also when reportError() throws', () => {
  const { ids, log, keys } = showChangingList('returning-list', 'one stops');
  throwReportedErrors();
  ids.value = ['two', 'three'];
  assert.throws(flush, /broken: one stops/);

  ids.value = ['one', 'two', 'three'];
  flush();
  assert.deepEqual(log, ['one stops', 'one starts']);
  assert.deepEqual(keys(), ['one', 'two', 'three']);
});

test('a list completes its change after errors in cleanups, also when reportError() throws', () => {
  const { ids, log, keys } = showChangingList('changing-list', 'one stops', 'two stops');
  throwReportedErrors();
  ids.value = ['four', 'three'];
  assert.throws(flush, /broken: one stops/, 'the caller gets the first error');
  assert.deepEqual(log, ['one stops', 'two stops', 'four starts']);
  assert.deepEqual(keys(), ['four', 'three']);
});

test('a list completes its change after errors in setups, also when reportError() throws', () => {
  const { ids, log, keys } = showChangingList('growing-list', 'four starts', 'five starts');
  throwReportedErrors();
  ids.value = ['four', 'five', 'six', 'one'];
  assert.throws(flush, /broken: four starts/, 'the caller gets the first error');
  assert.deepEqual(log, [
    'two stops',
    'three stops',
    'four starts',
    'four stops',
    'five starts',
    'five stops',
    'six starts',
  ]);
  assert.deepEqual(keys(), ['four', 'five', 'six', 'one']);
});

test('bindInput() stops after an error in its first run, also when reportError() throws', () => {
  const path = signal('one.txt');
  define('file-card', ({ get }) => {
    bindInput(get('input'), 'value', path);
  });
  page('<file-card><input type="file"></file-card>');
  throwReportedErrors();
  // Only the user can select a file, so the input throws an error for each new value.
  assert.throws(flush);

  path.value = 'two.txt';
  flush();
});

test('an input keeps its value when the first read of its signal throws an error', () => {
  const failure = new Error('broken signal');
  const reported: unknown[] = [];
  globalThis.reportError = (error) => reported.push(error);
  const input = page('<input value="Ada">') as HTMLInputElement;
  bindInput(input, 'value', {
    get value(): string {
      throw failure;
    },
    set value(_next) {},
  });
  assert.deepEqual(reported, [failure]);
  input.dispatchEvent(new Event('change', { bubbles: true }));
  assert.equal(input.value, 'Ada');
});

test('all shared values stop after an error in one, also when reportError() throws', () => {
  const log: string[] = [];
  const tokens: Token<string>[] = ['first', 'second', 'third'].map(Symbol);
  define('giving-card', ({ host }) => {
    for (const token of tokens) {
      const name = String(token);
      shareWithChildren(host, token, () => {
        onCleanup(() => {
          log.push(name);
          throw new Error(`broken ${name}`);
        });
        return name;
      });
    }
  });
  define('taking-card', ({ host }) => {
    for (const token of tokens) assert.equal(readFromParent(host, token).value, String(token));
  });
  const element = page('<giving-card><taking-card></taking-card></giving-card>');
  flush();
  element.remove();
  throwReportedErrors();
  assert.throws(flush, /broken Symbol\(third\)/, 'the caller gets the first error');
  assert.deepEqual(log, ['Symbol(third)', 'Symbol(second)', 'Symbol(first)']);
});

test('the shared values stop after an error in a cleanup, also when reportError() throws', () => {
  const log: string[] = [];
  const token: Token<string> = Symbol('name');
  define('failing-giver', ({ host }) => {
    shareWithChildren(host, token, () => {
      onCleanup(() => log.push('value'));
      return 'name';
    });
    onCleanup(() => {
      throw new Error('broken cleanup');
    });
  });
  define('failing-taker', ({ host }) => {
    assert.equal(readFromParent(host, token).value, 'name');
  });
  const element = page('<failing-giver><failing-taker></failing-taker></failing-giver>');
  flush();
  element.remove();
  throwReportedErrors();
  assert.throws(flush, /broken cleanup/);
  flush();
  assert.deepEqual(log, ['value']);
});
