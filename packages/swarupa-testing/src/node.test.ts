import './node.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { define, effect, flush, on, signal } from 'swarupa';
import { cleanup, mount } from './index.ts';

/** With `NODE_TEST_CONTEXT`, a test run in the new process does not print its own results. */
const { NODE_TEST_CONTEXT: _, ...env } = process.env;

/** Run a module in a new process, because its error stops the process. */
function run(code: string) {
  const options = { cwd: join(import.meta.dirname, '..'), encoding: 'utf8', env } as const;
  return spawnSync(process.execPath, ['--input-type=module', '--eval', code], options);
}

test('an error in a setup sends an error event to the window', () => {
  const failure = new Error('broken setup');
  define('broken-card', () => {
    throw failure;
  });
  const events: ErrorEvent[] = [];
  const listener = (event: ErrorEvent) => {
    event.preventDefault();
    events.push(event);
  };
  window.addEventListener('error', listener);
  mount('<broken-card></broken-card>');
  cleanup();
  window.removeEventListener('error', listener);
  assert.equal(events.length, 1);
  assert.equal(events[0]?.error, failure);
  assert.equal(events[0]?.message, 'Error: broken setup');
});

test('an error that no listener prevents stops the process after the current code', () => {
  const { status, stderr, stdout } = run(`
    import 'swarupa-testing/node';
    window.addEventListener('error', () => console.log('event'));
    reportError(new Error('broken setup'));
    console.log('next line');
  `);
  assert.equal(stdout, 'event\nnext line\n');
  assert.match(stderr, /Error: broken setup/);
  assert.equal(status, 1);
});

for (const kind of ['', 'async ']) {
  test(`a component with an error fails the run of ${kind || 'sync '}tests`, () => {
    const { status, stdout } = run(`
      import 'swarupa-testing/node';
      import { test } from 'node:test';
      import { define } from 'swarupa';
      import { mount } from 'swarupa-testing';
      define('broken-card', () => {
        throw new Error('broken setup');
      });
      test('mount', ${kind}() => {
        mount('<broken-card></broken-card>');
      });
    `);
    assert.match(stdout, /Error: broken setup/);
    assert.equal(status, 1);
  });
}

test('a form field sends its value, refuses an incorrect one and follows a reset', () => {
  define(
    'rating-field',
    ({ get, internals }) => {
      const value = signal('');
      effect(() => {
        internals.setFormValue(value.value);
        internals.setValidity({ valueMissing: !value.value }, value.value ? '' : 'Select a rating');
      });
      on(get('button'), 'click', () => {
        value.value = 'good';
      });
      on(document, 'reset', ({ target }) => {
        if (target === internals.form) value.value = '';
      });
    },
    { formAssociated: true },
  );
  const form = mount<HTMLFormElement>(`
    <form>
      <rating-field name="food"><button type="button">Good</button></rating-field>
      <button class="send">Send</button>
    </form>
  `);
  const sent: unknown[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sent.push([...new FormData(form)]);
  });
  const send = form.querySelector<HTMLButtonElement>('.send');
  send?.click();
  assert.deepEqual(sent, []);

  form.querySelector('button')?.click();
  flush();
  send?.click();
  assert.deepEqual(sent, [[['food', 'good']]]);

  form.reset();
  flush();
  send?.click();
  assert.equal(sent.length, 1);
  cleanup();
});

test('the import needs no package for form fields', () => {
  const { status, stderr } = run(`
    import assert from 'node:assert/strict';
    import { registerHooks } from 'node:module';
    registerHooks({
      resolve(name, context, next) {
        if (name !== 'element-internals-polyfill') return next(name, context);
        throw Object.assign(new Error('not installed'), { code: 'MODULE_NOT_FOUND' });
      },
    });
    await import('swarupa-testing/node');
    assert.equal('attachInternals' in HTMLElement.prototype, false);
    assert.equal(typeof reportError, 'function');
  `);
  assert.equal(status, 0, stderr);
});

test('the import keeps an attachInternals() that exists', () => {
  const { status, stderr } = run(`
    import assert from 'node:assert/strict';
    import { GlobalRegistrator } from '@happy-dom/global-registrator';
    GlobalRegistrator.register();
    const attachInternals = () => {};
    HTMLElement.prototype.attachInternals = attachInternals;
    await import('swarupa-testing/node');
    assert.ok(HTMLElement.prototype.attachInternals === attachInternals);
  `);
  assert.equal(status, 0, stderr);
});

test('the import does not need happy-dom when a document exists', () => {
  const { status, stderr } = run(`
    import assert from 'node:assert/strict';
    import { registerHooks } from 'node:module';
    registerHooks({
      resolve(name, context, next) {
        if (name.includes('happy-dom')) throw new Error('happy-dom is not installed');
        return next(name, context);
      },
    });
    globalThis.document = {};
    await import('swarupa-testing/node');
    assert.equal(typeof reportError, 'function');
  `);
  assert.equal(status, 0, stderr);
});

test('the import keeps a document and a reportError that exist', () => {
  const { status, stderr } = run(`
    import assert from 'node:assert/strict';
    import { GlobalRegistrator } from '@happy-dom/global-registrator';
    GlobalRegistrator.register();
    const { document } = globalThis;
    const reportError = () => {};
    globalThis.reportError = reportError;
    await import('swarupa-testing/node');
    assert.ok(globalThis.document === document);
    assert.ok(globalThis.reportError === reportError);
  `);
  assert.equal(status, 0, stderr);
});

test('the main entry needs no browser globals to load', () => {
  const { status, stderr } = run("import 'swarupa-testing';");
  assert.equal(status, 0, stderr);
});
