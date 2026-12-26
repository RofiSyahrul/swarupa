import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBoard } from 'swarupa-examples/task-board/read-board.ts';
import {
  addTask,
  isShown,
  queryOf,
  statusOf,
} from 'swarupa-examples/task-board/task-board.shared.ts';

const read = (query: string) => readBoard(new URLSearchParams(query));
const after = (query: string) => queryOf(read(query));
const many = (count: number) =>
  Array.from({ length: count }, (_, index) => `task=${index}`).join('&');

test('without parameters, the board has three tasks', () => {
  assert.deepEqual(
    read('utm=1').tasks.map(({ name, isDone }) => [name, isDone]),
    [
      ['Water the plants', false],
      ['Repair the lamp', true],
      ['Buy bread', false],
    ],
  );
});

test('the address keeps the names, the states and the sequence of the tasks', () => {
  const query = '?task=A+%26+B&done=C&task=D&show=open';
  assert.deepEqual(
    read(query).tasks.map(({ name, isDone }) => [name, isDone]),
    [
      ['A & B', false],
      ['C', true],
      ['D', false],
    ],
  );
  assert.equal(after(query), query);
});

test('a list without tasks stays empty', () => {
  assert.equal(after('task=A&remove=0'), '?show=all');
  assert.deepEqual(read('show=all').tasks, []);
});

test('a button of the form changes the tasks', () => {
  assert.equal(after('task=A&new=+B+&action=add'), '?task=A&task=B');
  assert.equal(after('task=A&task=B&toggle=1'), '?task=A&done=B');
  assert.equal(after('done=A&task=B&toggle=0'), '?task=A&task=B');
  assert.equal(after('task=A&task=B&remove=0'), '?task=B');
  assert.equal(after('task=A&show=open&show=done'), '?task=A&show=done');
  assert.equal(after('task=A&show=done&show=open'), '?task=A&show=open');
  assert.equal(after('task=A&show=done&show=all'), '?task=A');
});

test('a wrong number, an empty name or a wrong view changes nothing', () => {
  for (const other of [
    'toggle=9',
    'remove=-1',
    'remove=x',
    'new=+&action=add',
    'show=x',
    'new=B',
  ]) {
    assert.equal(after(`task=A&${other}`), '?task=A', other);
  }
});

test('the board has at most 20 tasks of 80 characters', () => {
  assert.equal(read(many(30)).tasks.length, 20);
  assert.equal(read(`task=${'a'.repeat(200)}`).tasks[0]?.name.length, 80);
  assert.equal(read(`${many(20)}&new=B&action=add`).tasks.length, 20);
  const { tasks } = read(many(20));
  assert.equal(addTask(tasks, 'B', 'b'), tasks);
});

test('the address of a board does not change when the server reads it again', () => {
  for (const query of [
    `task=${'a '.repeat(100)}`,
    `task=${'😀'.repeat(90)}`,
    'task=%F0%9F&done=%20',
    'show=open',
  ]) {
    const first = after(query);
    assert.equal(after(first), first);
  }
});

test('each view shows its tasks', () => {
  const [open, done] = read('task=A&done=B').tasks;
  assert.ok(open && done);
  assert.deepEqual(
    (['all', 'open', 'done'] as const).map((show) => [isShown(open, show), isShown(done, show)]),
    [
      [true, true],
      [true, false],
      [false, true],
    ],
  );
});

test('the status has the number of open tasks, or says that the list is full', () => {
  assert.equal(statusOf(read('task=A&done=B&task=C').tasks), 'Open tasks: 2 of 3.');
  assert.equal(statusOf(read('done=B').tasks), 'Open tasks: 0 of 1.');
  assert.equal(statusOf(read(many(20)).tasks), 'The list is full. Remove a task to add a new one.');
});
