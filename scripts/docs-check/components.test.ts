import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkComponents } from './components.ts';

const FILE = 'docs/site/guide/events.md';
const blockOf = (code: string, indent = '') =>
  ['```ts', ...code.split('\n'), '```'].map((line) => indent + line).join('\n');
const CODE = blockOf("define('close-box', ({ host }) => {\n  host.remove();\n});");

const messages = (page: string, exceptions: Record<string, string[]> = {}, file = FILE) =>
  checkComponents(new Map([[file, page]]), new Map(Object.entries(exceptions))).map(
    (problem) => `${problem.file}: ${problem.message}`,
  );

test('a component in a code block must be an example', () => {
  const problem = `${FILE}: <close-box> is only code. Make it a folder in examples/`;
  assert.deepEqual(messages(`# Events\n\n${CODE}\n`), [problem]);
  const inList = blockOf("  define('close-box', () => {});", '   ');
  assert.deepEqual(messages(`# Events\n\n1. Text:\n\n${inList}\n`), [problem]);
  assert.deepEqual(messages(`${CODE}\n\n${CODE}\n`), [problem]);
  for (const call of [
    'define("close-box", a)',
    'define(`close-box`, a)',
    "define<A>('close-box', a)",
  ]) {
    assert.deepEqual(messages(blockOf(call)), [problem]);
  }
});

test('a call without a name, a sentence and other code are not a component', () => {
  for (const page of [
    blockOf('define(tag, setup)'),
    "Call `define('close-box', setup)` one time.",
    blockOf("on(button, 'click', () => {});"),
  ]) {
    assert.deepEqual(messages(page), []);
  }
});

test('a file outside the site can have a component', () => {
  assert.deepEqual(messages(CODE, {}, 'docs/specs/a.md'), []);
});

test('an exception is for one component on one page', () => {
  assert.deepEqual(messages(CODE, { [FILE]: ['close-box'] }), []);
  assert.equal(
    messages(CODE, { [FILE]: ['close-box'], 'docs/site/a.md': ['close-box'] }).length,
    1,
  );
});

test('an exception that no page needs is an error', () => {
  assert.deepEqual(messages('# Events\n', { [FILE]: ['close-box'] }), [
    `${FILE}: has no <close-box> in its code. Delete its exception in components.ts`,
  ]);
});
