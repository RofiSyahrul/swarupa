import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { bindClass, bindText } from './bindings.ts';
import { define } from './define.ts';
import { each } from './each.ts';
import { flush } from './flush.ts';
import { createScope, onCleanup } from './scope.ts';
import { effect, signal } from './signals.ts';
import { page } from './testing/dom.ts';

interface Task {
  id: string;
  name: string;
}

const task = (id: string, name = id): Task => ({ id, name });
const listHtml = (rows = '') =>
  `<ul class="tasks"><template><li><b></b></li></template>${rows}</ul>`;
const rowHtml = (id: string, name = id) => `<li data-key="${id}"><b>${name}</b></li>`;
const rows = (list: HTMLElement) => [...list.querySelectorAll('li')];
// assert.equal() with two elements prints the full DOM when it fails, which takes minutes.
const isSame = (a: Element | undefined, b: Element | undefined) => a !== undefined && a === b;
const texts = (list: HTMLElement) => rows(list).map((row) => row.textContent);

let reported: unknown[] = [];
beforeEach(() => {
  reported = [];
  globalThis.reportError = (error) => reported.push(error);
});

function showTasks(list: HTMLElement, tasks: { readonly value: Task[] }) {
  each(
    list,
    () => tasks.value,
    ({ id }) => id,
    ({ get }, item) => bindText(get('b'), () => item.value.name),
  );
}

test('each adds, removes and reorders rows, and a key keeps its element', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b'), task('c')]);
  showTasks(list, tasks);
  assert.deepEqual(texts(list), ['a', 'b', 'c']);
  const [a, , c] = rows(list);

  tasks.value = [task('c'), task('d'), task('a')];
  flush();
  assert.deepEqual(texts(list), ['c', 'd', 'a']);
  assert.ok(isSame(rows(list)[0], c));
  assert.ok(isSame(rows(list)[2], a));

  tasks.value = [];
  flush();
  assert.deepEqual(texts(list), []);
  tasks.value = [task('a')];
  flush();
  assert.deepEqual(texts(list), ['a'], 'the template is still there');
});

test('each does not move the other rows when it removes one', () => {
  const list = page(listHtml());
  const tasks = signal(['a', 'b', 'c', 'd'].map((id) => task(id)));
  showTasks(list, tasks);
  const observer = new MutationObserver(() => {});
  observer.observe(list, { childList: true });
  tasks.value = tasks.value.filter(({ id }) => id !== 'b');
  flush();
  assert.equal(observer.takeRecords().length, 1);
});

test('each keeps the rows from the server, and writes nothing when they are the same', () => {
  const list = page(listHtml(rowHtml('a') + rowHtml('b')));
  const before = rows(list);
  const observer = new MutationObserver(() => {});
  observer.observe(list, { attributes: true, characterData: true, childList: true, subtree: true });
  const tasks = signal([task('a'), task('b')]);
  showTasks(list, tasks);
  assert.equal(observer.takeRecords().length, 0);
  assert.ok(rows(list).every((row, index) => isSame(row, before[index])));

  tasks.value = [task('b', 'new name')];
  flush();
  assert.deepEqual(texts(list), ['new name']);
  assert.ok(isSame(rows(list)[0], before[1]));
});

test('each removes the rows from the server that are not in the items', () => {
  const list = page(listHtml(rowHtml('old') + rowHtml('a')));
  showTasks(list, signal([task('a')]));
  assert.deepEqual(texts(list), ['a']);
});

test('a changed item changes only its own row, and the setup does not run again', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  const log: string[] = [];
  each(
    list,
    () => tasks.value,
    ({ id }) => id,
    ({ host, get }, item) => {
      log.push(`setup ${item.value.id}`);
      bindText(get('b'), () => item.value.name);
      bindClass(host, 'long', () => item.value.name.length > 3);
    },
  );
  const [a, b] = tasks.value;
  assert.ok(a && b);
  const observer = new MutationObserver(() => {});
  observer.observe(rows(list)[0] as Element, { childList: true, subtree: true });
  tasks.value = [a, task('b', 'longer')];
  flush();
  assert.deepEqual(log, ['setup a', 'setup b']);
  assert.deepEqual(texts(list), ['a', 'longer']);
  assert.equal(rows(list)[1]?.className, 'long');
  assert.equal(observer.takeRecords().length, 0);
});

test('a signal that the setup reads does not start the list again', () => {
  const list = page(listHtml());
  const other = signal(1);
  let runs = 0;
  each(
    list,
    () => {
      runs += 1;
      return [task('a')];
    },
    ({ id }) => id,
    (_context, item) => {
      other.value;
      item.value;
    },
  );
  other.value = 2;
  flush();
  assert.equal(runs, 1);
});

test('the work of a row stops when the row goes away, and when the scope of the list goes away', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  const count = signal(1);
  const log: string[] = [];
  const scope = createScope();
  scope.run(() => {
    each(
      list,
      () => tasks.value,
      ({ id }) => id,
      (_context, item) => {
        const { id } = item.value;
        effect(() => {
          log.push(`${id} ${count.value}`);
        });
        onCleanup(() => log.push(`${id} stops`));
      },
    );
  });
  log.length = 0;
  tasks.value = [task('b')];
  flush();
  count.value = 2;
  flush();
  assert.deepEqual(log, ['a stops', 'b 2']);

  scope.dispose();
  count.value = 3;
  tasks.value = [];
  flush();
  assert.deepEqual(log, ['a stops', 'b 2', 'b stops']);
  assert.deepEqual(texts(list), [''], 'the page keeps the row of a component that leaves');
});

test('a list works again after its component leaves the page and returns', () => {
  const tasks = signal([task('a')]);
  define('task-list', ({ get }) => showTasks(get('.tasks'), tasks));
  const element = page(`<task-list>${listHtml()}</task-list>`);
  flush();
  const [row] = rows(element);
  element.remove();
  flush();
  tasks.value = [task('a', 'changed'), task('b')];
  document.body.append(element);
  flush();
  assert.deepEqual(texts(element), ['changed', 'b']);
  assert.ok(isSame(rows(element)[0], row));
});

test('two rows with the same key are an error, and the list does not change', () => {
  const list = page(listHtml());
  const tasks = signal([task('a')]);
  showTasks(list, tasks);
  tasks.value = [task('b'), task('b')];
  flush();
  assert.equal(reported.length, 1);
  assert.match(String(reported[0]), /<ul class="tasks">.*"b"/);
  assert.deepEqual(texts(list), ['a']);
});

test('a list without a template is an error that names the list', () => {
  const list = page('<ul class="tasks"></ul>');
  assert.throws(() => showTasks(list, signal([])), /<ul class="tasks">.*<template>/);
});

test('a row with a broken setup is reported, and the other rows continue', () => {
  const list = page(listHtml());
  const failure = new Error('broken row');
  each(
    list,
    () => [task('a'), task('b')],
    ({ id }) => id,
    ({ get }, item) => {
      if (item.value.id === 'a') throw failure;
      bindText(get('b'), () => item.value.name);
    },
  );
  assert.deepEqual(reported, [failure]);
  assert.deepEqual(texts(list), ['', 'b']);
});

test('the functions of a row search only in that row', () => {
  const list = page(listHtml(rowHtml('a') + rowHtml('b')));
  const found: number[] = [];
  each(
    list,
    () => [task('a'), task('b')],
    ({ id }) => id,
    ({ queryAll }) => found.push(queryAll('b').length),
  );
  assert.deepEqual(found, [1, 1]);
});

test('a row can contain a list', () => {
  const list = page(`<ul><template><li>
    <p><template><i></i></template></p>
  </li></template></ul>`);
  const groups = signal([
    { id: 'a', dots: 2 },
    { id: 'b', dots: 1 },
  ]);
  each(
    list,
    () => groups.value,
    ({ id }) => id,
    ({ get }, group) => {
      each(
        get('p'),
        () => Array.from({ length: group.value.dots }, (_, index) => index),
        (index) => index,
        () => {},
      );
    },
  );
  const dots = () => rows(list).map((row) => row.querySelectorAll('i').length);
  assert.deepEqual(dots(), [2, 1]);
  groups.value = [
    { id: 'b', dots: 3 },
    { id: 'a', dots: 0 },
  ];
  flush();
  assert.deepEqual(dots(), [3, 0]);
});

test('a new row is on the page before its setup, as a row from the server is', () => {
  const list = page(listHtml(rowHtml('a')));
  const connected: boolean[] = [];
  each(
    list,
    () => [task('a'), task('b')],
    ({ id }) => id,
    ({ host }) => connected.push(host.isConnected),
  );
  assert.deepEqual(connected, [true, true]);
});

test('the work of a row stops when other code removed its element before its item goes away', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  const log: string[] = [];
  each(
    list,
    () => tasks.value,
    ({ id }) => id,
    (_context, item) => {
      const { id } = item.value;
      log.push(`${id} starts`);
      onCleanup(() => log.push(`${id} stops`));
    },
  );
  log.length = 0;
  rows(list)[0]?.remove();
  tasks.value = [task('b')];
  flush();
  assert.deepEqual(log, ['a stops']);
  tasks.value = [task('a'), task('b')];
  flush();
  assert.deepEqual(log, ['a stops', 'a starts']);
});

test('a second element with the key of a row goes away, and the row continues', () => {
  const list = page(listHtml());
  const tasks = signal([task('a')]);
  showTasks(list, tasks);
  const [row] = rows(list);
  assert.ok(row);
  row.before(row.cloneNode(true));
  tasks.value = [task('a', 'changed')];
  flush();
  assert.deepEqual(texts(list), ['changed']);
  assert.ok(isSame(rows(list)[0], row));
});
