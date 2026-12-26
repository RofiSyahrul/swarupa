import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import type { Loader, LoaderContext } from 'astro/loaders';
import { withSearchFile } from './search-file.ts';

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'search-file-'));
  mkdirSync(join(root, 'examples/save-button'), { recursive: true });
  writeFileSync(join(root, 'examples/save-button/save-button.ts'), 'first();\n');
});
afterEach(() => rmSync(root, { recursive: true }));

const PAGE = '# First\n\nText.\n\n[Save](../../../examples/save-button/)\n';
const entry = (body: string) => ({ id: 'start/first', body, data: { order: 10 } });

/** The part of Astro that a loader uses. With `isDev`, it has a watcher. */
function createAstro(isDev = false) {
  const entries = new Map<string, ReturnType<typeof entry>>();
  const watcher = Object.assign(new EventEmitter(), { add: () => {} });
  const logger = Object.assign(new EventEmitter(), {
    warn: (text: string) => logger.emit('warn', text),
  });
  const store = {
    set: (page: ReturnType<typeof entry>) => entries.set(page.id, page),
    delete: (id: string) => entries.delete(id),
    values: () => [...entries.values()],
  };
  const context = { store, logger, ...(isDev && { watcher }) } as unknown as LoaderContext;
  return { context, watcher, logger };
}

const file = () => join(root, '.astro/search-pages.json');
const texts = () =>
  JSON.parse(readFileSync(file(), 'utf8')).map(({ path, text }: { path: string; text: string }) => [
    path,
    text,
  ]);

/** Loads one page. The result changes this page later, as Astro does in `dev`. */
async function load(astro: ReturnType<typeof createAstro>, body: string) {
  let change = (_body: string) => {};
  const pages: Loader = {
    name: 'pages',
    load: async ({ store }) => {
      change = (text) => store.set(entry(text));
      change(body);
    },
  };
  await withSearchFile(pages, { file: file(), examples: join(root, 'examples') }).load(
    astro.context,
  );
  return (text: string) => change(text);
}

test('the file has the pages of the collection, with the code of their examples', async () => {
  await load(createAstro(), PAGE);
  assert.deepEqual(texts(), [['/start/first', 'Text. Save first();']]);
});

test('a change of a page or of an example in dev writes the file again', async () => {
  const astro = createAstro(true);
  const change = await load(astro, PAGE);
  change(PAGE.replace('Text', 'New text'));
  await new Promise(setImmediate);
  assert.deepEqual(texts(), [['/start/first', 'New text. Save first();']]);

  const example = join(root, 'examples/save-button/save-button.ts');
  writeFileSync(example, 'second();\n');
  astro.watcher.emit('all', 'change', example);
  await new Promise(setImmediate);
  assert.deepEqual(texts(), [['/start/first', 'New text. Save second();']]);
});

test('an incomplete page stops the build, but in dev it is only a warning', async () => {
  await assert.rejects(load(createAstro(), 'Text.'), /start\/first\.md needs a "# title"/);
  assert.equal(existsSync(file()), false);
  const astro = createAstro(true);
  const warning = once(astro.logger, 'warn');
  await load(astro, 'Text.');
  assert.match(String(await warning), /start\/first\.md needs a "# title"/);
});
