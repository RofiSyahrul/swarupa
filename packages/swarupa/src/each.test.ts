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

/** Show `before`, change the items to `after`, and return the keys on the page and of the moved rows. */
function change(before: string, after: string, html = listHtml()) {
  const list = page(html);
  const tasks = signal([...before].map((id) => task(id)));
  showTasks(list, tasks);
  const observer = new MutationObserver(() => {});
  observer.observe(list, { childList: true });
  tasks.value = [...after].map((id) => task(id));
  flush();
  const keysOf = (elements: Iterable<unknown>) =>
    [...elements].map((element) => (element as HTMLElement).dataset.key ?? '-').join('');
  // A row that moves is in the records two times: the page loses it, then gets it.
  const moved = observer
    .takeRecords()
    .flatMap(({ addedNodes }) => [...addedNodes])
    .filter((node) => before.includes((node as HTMLElement).dataset.key ?? '-'));
  return { keys: keysOf(list.querySelectorAll(':scope > :not(template)')), moved: keysOf(moved) };
}

test('only the first row moves when it becomes the last one', () => {
  assert.deepEqual(change('abcde', 'bcdea'), { keys: 'bcdea', moved: 'a' });
});

test('a row that moves down to the middle does not move the others', () => {
  assert.deepEqual(change('abcde', 'bcade'), { keys: 'bcade', moved: 'a' }, 'to the middle');
  assert.deepEqual(change('abcde', 'acdbe'), { keys: 'acdbe', moved: 'b' }, 'from the middle');
});

test('a row that moves up does not move the others', () => {
  assert.deepEqual(change('abcde', 'eabcd'), { keys: 'eabcd', moved: 'e' }, 'to the start');
  assert.deepEqual(change('abcde', 'adbce'), { keys: 'adbce', moved: 'd' }, 'up');
});

test('when two neighbors change places, only the second one moves', () => {
  assert.deepEqual(change('abcd', 'bacd'), { keys: 'bacd', moved: 'b' });
});

test('one row moves alone also when other rows come and go', () => {
  assert.deepEqual(change('abcde', 'bceax'), { keys: 'bceax', moved: 'a' });
  assert.deepEqual(change('abcde', 'bcexa'), { keys: 'bcexa', moved: 'a' });
  assert.deepEqual(change('abcde', 'xbcea'), { keys: 'xbcea', moved: 'a' });
});

test('a reversed list moves each row one time at most', () => {
  assert.deepEqual(change('abcde', 'edcba'), { keys: 'edcba', moved: 'edcb' });
});

/** Each sequence of some of `keys`, also the empty one. */
function sequencesOf(keys: string): string[] {
  const longer = [...keys].flatMap((key) =>
    sequencesOf(keys.replace(key, '')).map((rest) => key + rest),
  );
  return ['', ...longer];
}

test('each change of the sequence gives the correct rows, and the elements after them stay there', () => {
  const html = listHtml('<li class="end"></li>');
  const sequences = sequencesOf('abcdex');
  assert.equal(sequences.length, 1957);
  for (const after of sequences) {
    const { keys, moved } = change('abcde', after, html);
    assert.equal(keys, `${after}-`);
    assert.equal(new Set(moved).size, moved.length, `${after}: no row moves two times`);
  }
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

test('each does not read the keys of the rows that started', () => {
  const list = page(listHtml(rowHtml('a') + rowHtml('b') + rowHtml('c')));
  const tasks = signal([task('a'), task('b'), task('c')]);
  showTasks(list, tasks);
  const reads: string[] = [];
  for (const row of rows(list)) {
    const { dataset } = row;
    Object.defineProperty(row, 'dataset', {
      get: () => {
        reads.push(row.textContent ?? '');
        return dataset;
      },
    });
  }
  tasks.value = [task('b', 'changed'), task('d'), task('a'), task('c')];
  flush();
  assert.deepEqual(texts(list), ['changed', 'd', 'a', 'c']);
  assert.deepEqual(reads, []);
});

test('the element of a row returns when other code replaced it', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  showTasks(list, tasks);
  const [row] = rows(list);
  assert.ok(row);
  row.replaceWith(row.cloneNode(true));
  tasks.value = [task('a', 'changed'), task('b')];
  flush();
  assert.deepEqual(texts(list), ['changed', 'b']);
  assert.ok(isSame(rows(list)[0], row));
});

test('a new item uses the element that other code added for it', () => {
  const list = page(listHtml(rowHtml('a')));
  const tasks = signal([task('a')]);
  showTasks(list, tasks);
  list.insertAdjacentHTML('beforeend', rowHtml('b'));
  const added = rows(list)[1];
  tasks.value = [task('a'), task('b')];
  flush();
  assert.deepEqual(texts(list), ['a', 'b']);
  assert.ok(isSame(rows(list)[1], added));
});

test('the elements of the rows that leave go away after their cleanups', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  const log: string[] = [];
  each(
    list,
    () => tasks.value,
    ({ id }) => id,
    (_context, item) => {
      const { id } = item.value;
      onCleanup(() => log.push(`${id} stops with ${rows(list).length} rows`));
    },
  );
  tasks.value = [];
  flush();
  assert.deepEqual(log, ['a stops with 2 rows', 'b stops with 2 rows']);
  assert.equal(rows(list).length, 0);
});

test('a cleanup can move the element of its row out of the list', () => {
  const list = page(listHtml());
  const archive = document.createElement('ul');
  const tasks = signal([task('a'), task('b')]);
  each(
    list,
    () => tasks.value,
    ({ id }) => id,
    ({ host }) => onCleanup(() => archive.append(host)),
  );
  const [row] = rows(list);
  tasks.value = [task('b')];
  flush();
  assert.equal(rows(list).length, 1);
  assert.ok(isSame(rows(archive)[0], row));
});

test('a cleanup can keep the element of its row on the page without the key', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  each(
    list,
    () => tasks.value,
    ({ id }) => id,
    ({ host }) => onCleanup(() => host.removeAttribute('data-key')),
  );
  const [row] = rows(list);
  tasks.value = [task('b')];
  flush();
  assert.equal(rows(list).length, 2);
  assert.ok(rows(list).some((element) => isSame(element, row)));
});

test('the element of a row returns when the cleanup of another row replaced it', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  each(
    list,
    () => tasks.value,
    ({ id }) => id,
    (_context, item) => {
      if (item.value.id !== 'b') return;
      onCleanup(() => rows(list)[0]?.replaceWith(rows(list)[0]?.cloneNode(true) as Element));
    },
  );
  const [row] = rows(list);
  tasks.value = [task('a')];
  flush();
  assert.equal(rows(list).length, 1);
  assert.ok(isSame(rows(list)[0], row));
});

test('a second element of a row goes away also when another row lost its key', () => {
  const list = page(listHtml());
  const tasks = signal([task('a'), task('b')]);
  showTasks(list, tasks);
  const [a, b] = rows(list);
  assert.ok(a && b);
  a.removeAttribute('data-key');
  b.after(b.cloneNode(true));
  tasks.value = [task('a', 'changed'), task('b')];
  flush();
  assert.deepEqual(texts(list), ['changed', 'b']);
  assert.ok(isSame(rows(list)[1], b));
});

test('each row keeps its own element when other code changes the key of one', () => {
  const list = page(listHtml());
  const tasks = signal([task('a')]);
  showTasks(list, tasks);
  const [row] = rows(list);
  assert.ok(row);
  row.dataset.key = 'b';
  tasks.value = [task('a'), task('b')];
  flush();
  assert.deepEqual(texts(list), ['a', 'b']);
  assert.ok(isSame(rows(list)[0], row));
});
