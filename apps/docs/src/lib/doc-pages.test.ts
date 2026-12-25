import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readDocPages, sectionOf } from './doc-pages.ts';

const entry = (id: string, body: string, order = 10) => ({ id, body, data: { order } });

test('a page gets its address, title and description from the file', () => {
  const [page] = readDocPages([
    entry(
      'api/components/define',
      '\n# `define()`\n\nRegisters a [component](../x.md): a custom\nelement and its **setup**.\n\n## More\n',
    ),
  ]);
  assert.equal(page?.path, '/api/components/define');
  assert.equal(page?.title, 'define()');
  assert.equal(page?.description, 'Registers a component: a custom element and its setup.');
});

test('the text of a page has the words of the code, without the marks of Markdown', () => {
  const [page] = readDocPages([
    entry(
      'start/events',
      '# Events\n\nOne.\n\n## Listen `now`\n\n- a *b*\n\n```ts\non(get("a"), "click"); // *c*\n```\n',
    ),
  ]);
  assert.equal(page?.text, 'One. Listen now a b on(get("a"), "click"); // *c*');
  assert.deepEqual(page?.headings, ['Listen now']);
});

test('a comment in a code block is not a heading', () => {
  const [page] = readDocPages([entry('start/a', '# A\n\nText.\n\n```sh\n# install it\n```\n')]);
  assert.deepEqual(page?.headings, []);
});

test('the pages follow the sequence of the folders, then their order', () => {
  const pages = readDocPages([
    entry('api/components/on', '# on\n\nText.', 20),
    entry('guide/events', '# Events\n\nText.', 5),
    entry('api/components/define', '# define\n\nText.', 10),
    entry('start/first', '# First\n\nText.', 90),
  ]);
  assert.deepEqual(
    pages.map(({ path }) => path),
    ['/start/first', '/guide/events', '/api/components/define', '/api/components/on'],
  );
});

test('a folder that is not in the list is an error with the name of the file', () => {
  assert.throws(() => readDocPages([entry('misc/a', '# A\n\nText.')]), /misc\/a/);
});

test('the first paragraph can start with code', () => {
  const [page] = readDocPages([entry('start/on', '# on\n\n`on()` listens to an event.')]);
  assert.equal(page?.description, 'on() listens to an event.');
});

test('a page without a title or a first paragraph is an error with the name of the file', () => {
  assert.throws(() => readDocPages([entry('start/a', 'Text.')]), /start\/a/);
  assert.throws(() => readDocPages([entry('start/a', '# A\n\n## B\n\nText.')]), /start\/a/);
  assert.throws(() => readDocPages([entry('start/a', '# A\n\n```ts\non()\n```')]), /start\/a/);
});

test('two pages of a folder with the same order are an error', () => {
  assert.throws(
    () => readDocPages([entry('start/a', '# A\n\nText.'), entry('start/b', '# B\n\nText.')]),
    /start\/a.*start\/b/,
  );
});

test('the section of an address is an entry of the main menu', () => {
  assert.equal(sectionOf('/guide/events')?.name, 'Guide');
  assert.equal(sectionOf('/start/getting-started')?.name, 'Guide');
  assert.equal(sectionOf('/api/shared-values/share')?.name, 'API');
  assert.equal(sectionOf('/'), undefined);
  assert.equal(sectionOf('/apis/components/x'), undefined);
});
