import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { define } from './define.ts';
import { flush } from './flush.ts';
import { onCleanup } from './scope.ts';
import { readFromParent, shareWithChildren, type Token } from './shared-values.ts';
import { effect, signal } from './signals.ts';
import { page } from './testing/dom.ts';

let readyState: DocumentReadyState;
beforeEach(() => {
  readyState = 'loading';
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => readyState });
});
afterEach(() => {
  Reflect.deleteProperty(document, 'readyState');
});

/** The browser read all the HTML. */
function endLoading() {
  readyState = 'interactive';
  document.dispatchEvent(new Event('readystatechange'));
}

test('components wait while the browser loads the HTML, then start one time in document order', async () => {
  const log: string[] = [];
  const setup = ({ host }: { host: HTMLElement }) => {
    log.push(host.localName);
  };
  define('loading-child', setup);
  define('loading-parent', setup);
  const child = page('<loading-child></loading-child>');
  await Promise.resolve();
  flush();
  const parent = document.createElement('loading-parent');
  child.replaceWith(parent);
  parent.append(child);
  await Promise.resolve();
  flush();
  assert.deepEqual(log, []);

  endLoading();
  assert.deepEqual(log, [], 'the setups run in a microtask');
  await Promise.resolve();
  assert.deepEqual(log, ['loading-parent', 'loading-child']);

  document.dispatchEvent(new Event('readystatechange'));
  await Promise.resolve();
  assert.equal(log.length, 2);
});

test('a component that leaves while the browser loads the HTML does not start', async () => {
  const log: string[] = [];
  define('loading-visit', () => {
    log.push('setup');
    onCleanup(() => log.push('cleanup'));
  });
  page('<loading-visit></loading-visit>').remove();
  endLoading();
  await Promise.resolve();
  assert.deepEqual(log, []);
});

test('effects and shared values outside a component do not wait for the HTML', () => {
  const token: Token<string> = Symbol('token');
  const parent = page('<div><p></p></div>');
  const count = signal(1);
  const seen: unknown[] = [];
  const shared = readFromParent(parent.firstElementChild as HTMLElement, token);
  effect(() => {
    seen.push(`${count.value} ${shared.value}`);
  });
  shareWithChildren(parent, token, () => 'value');
  count.value = 2;
  flush();
  assert.deepEqual(seen, ['1 undefined', '2 value']);
});

test('a component that leaves just before document.open() stops after the HTML is complete', async () => {
  const log: string[] = [];
  define('loading-replaced', () => {
    onCleanup(() => log.push('cleanup'));
  });
  readyState = 'complete';
  const element = page('<loading-replaced></loading-replaced>');
  flush();
  element.remove();
  readyState = 'loading';
  await Promise.resolve();
  assert.deepEqual(log, []);

  endLoading();
  await Promise.resolve();
  assert.deepEqual(log, ['cleanup']);
});
