import assert from 'node:assert/strict';
import { test } from 'node:test';
import { define } from './define.ts';
import { onCleanup } from './scope.ts';
import { page } from './testing/dom.ts';

test('setup gets its element in a microtask after the element is on the page', async () => {
  const hosts: HTMLElement[] = [];
  define('test-setup', ({ host }) => {
    hosts.push(host);
  });

  const element = page('<test-setup></test-setup>');
  assert.deepEqual(hosts, [], 'setup does not run immediately');

  await Promise.resolve();
  assert.equal(hosts.length, 1);
  assert.ok(hosts[0] === element);
});

test('a component that leaves the page runs its cleanups', async () => {
  const calls: string[] = [];
  define('test-cleanup', ({ host }) => {
    onCleanup(() => calls.push(host.id));
  });

  const one = page('<test-cleanup id="one"></test-cleanup><test-cleanup id="two"></test-cleanup>');
  await Promise.resolve();
  one.remove();
  await Promise.resolve();
  assert.deepEqual(calls, ['one'], 'the other component stays active');
});

test('components that are added together set up in document order', async () => {
  const order: string[] = [];
  const setup = ({ host }: { host: HTMLElement }) => {
    order.push(host.id);
  };
  define('test-parent', setup);
  define('test-child', setup);

  // The last element is added first. Its tag is also different from the tag of the parent.
  page('<test-child id="last"></test-child>').insertAdjacentHTML(
    'beforebegin',
    '<test-parent id="parent"><test-child id="child"></test-child></test-parent>',
  );
  await Promise.resolve();
  assert.deepEqual(order, ['parent', 'child', 'last']);
});

test('a component that leaves before its setup does not set up', async () => {
  const hosts: string[] = [];
  define('test-short-visit', ({ host }) => {
    hosts.push(host.id);
  });

  page(
    '<test-short-visit id="gone"></test-short-visit><test-short-visit id="here"></test-short-visit>',
  ).remove();
  await Promise.resolve();
  assert.deepEqual(hosts, ['here']);
});

test('a component that an earlier setup removes does not set up', async () => {
  const log: string[] = [];
  define('test-clearer', ({ host }) => {
    log.push('parent');
    host.replaceChildren();
  });
  define('test-cleared', () => {
    log.push('child');
  });

  page('<test-clearer><test-cleared></test-cleared></test-clearer>');
  await Promise.resolve();
  assert.deepEqual(log, ['parent']);
});
