import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bind } from './bind.ts';
import { define } from './define.ts';
import { each } from './each.ts';
import { flush } from './flush.ts';
import { inject, provide, type Token } from './inject.ts';
import { onCleanup } from './scope.ts';
import { effect, signal } from './signals.ts';
import { page } from './testing/dom.ts';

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

/** `reportError()` throws, as in Node without a `reportError()`. */
function throwReportedErrors() {
  globalThis.reportError = (error) => {
    throw error;
  };
}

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

test('bind() stops after an error in its first run, also when reportError() throws', () => {
  const path = signal('one.txt');
  define('file-card', ({ get }) => {
    bind(get('input'), 'value', path);
  });
  page('<file-card><input type="file"></file-card>');
  throwReportedErrors();
  // Only the user can select a file, so the input throws an error for each new value.
  assert.throws(flush);

  path.value = 'two.txt';
  flush();
});

test('all provided values stop after an error in one, also when reportError() throws', () => {
  const log: string[] = [];
  const tokens: Token<string>[] = ['first', 'second', 'third'].map(Symbol);
  define('giving-card', ({ host }) => {
    for (const token of tokens) {
      const name = String(token);
      provide(host, token, () => {
        onCleanup(() => {
          log.push(name);
          throw new Error(`broken ${name}`);
        });
        return name;
      });
    }
  });
  define('taking-card', ({ host }) => {
    for (const token of tokens) assert.equal(inject(host, token).value, String(token));
  });
  const element = page('<giving-card><taking-card></taking-card></giving-card>');
  flush();
  element.remove();
  throwReportedErrors();
  // Each error stops a batch, and the other values stop in the next one.
  assert.throws(flush, /broken Symbol\(third\)/);
  assert.throws(flush, /broken Symbol\(second\)/);
  assert.throws(flush, /broken Symbol\(first\)/);
  flush();
  assert.deepEqual(log, ['Symbol(third)', 'Symbol(second)', 'Symbol(first)']);
});
