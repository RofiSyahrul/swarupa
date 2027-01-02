import assert from 'node:assert/strict';
import { test } from 'node:test';
import { grepOf, needsSite, type Repo, selectTests } from './rules.ts';

const E2E = 'apps/docs/e2e';
const LIBRARY = 'packages/swarupa/e2e/';
const HTMX_AND_TURBO = 'tests/htmx-and-turbo/';
const THREE = ['chromium', 'firefox', 'webkit'];
const SHARED_TESTS = ['menus', 'shell', 'transitions'].map((name) => `${E2E}/${name}.test.ts`);
const ALL_PAGES_TESTS = ['code', 'commands', 'index-pages', 'text-files', 'whole-site'].map(
  (name) => `${E2E}/${name}.test.ts`,
);

const repo: Repo = {
  files: new Map([
    [
      'packages/swarupa/src/index.ts',
      `export { bindGroup } from './bind-group.ts';
export { each } from './each.ts';
export {
  computed,
  type Signal,
  signal,
} from './signals.ts';`,
    ],
    ['packages/swarupa/src/bind-group.ts', "import { effect } from './signals.ts';"],
    ['packages/swarupa/src/each.ts', "import {\n  effect,\n} from './signals.ts';"],
    ['packages/swarupa/src/signals.ts', "import type { Owner } from './types.ts';"],
    ['packages/swarupa/src/types.ts', ''],
    ['packages/swarupa/e2e/lists.test.ts', ''],
    ['tests/htmx-and-turbo/guide.test.ts', ''],
    ['tests/htmx-and-turbo/turbo.test.ts', ''],
    ['examples/size-form/size-form.ts', "import { bindGroup, define } from 'swarupa';"],
    ['examples/task-list/task-list.ts', "import {\n  define,\n  each,\n} from 'swarupa';"],
    ['examples/plain-box/plain-box.ts', "import { define } from 'swarupa';"],
    ['examples/planet-table/planet-table.client.ts', "import { each } from 'swarupa';"],
    ['docs/site/guide/forms.md', '# Forms\n\n[Size form](../../../examples/size-form/)\n'],
    ['docs/site/more/numbers.md', '[Results](../../../benchmarks/results/signals.json)'],
    [`${E2E}/examples/size-form.test.ts`, "openExample(page, '/guide/forms', 'size-form')"],
    [`${E2E}/examples/task-list.test.ts`, ''],
    [`${E2E}/examples/plain-box.test.ts`, ''],
    [`${E2E}/examples/planet-table.test.ts`, ''],
    [`${E2E}/examples/tall-page.test.ts`, ''],
    [`${E2E}/benchmarks.test.ts`, ''],
    [`${E2E}/demos.test.ts`, "file: 'planet-table/planet-table.client.ts'"],
    [`${E2E}/landing.test.ts`, "'/guide/forms-and-more', 'my-size-form', 'size-form-old'"],
    [`${E2E}/page-types.ts`, "'/guide/forms'"],
    [`${E2E}/menus.test.ts`, "await open(page, '/guide/forms#a-heading');"],
    [`${E2E}/problem-report.test.ts`, ''],
    [`${E2E}/running-example.test.ts`, "await waitForExample(page, 'size-form');"],
    [`${E2E}/shell.test.ts`, ''],
    [`${E2E}/tables.test.ts`, ''],
    [`${E2E}/transitions.test.ts`, ''],
    [`${E2E}/pages.test.ts`, ''],
    [`${E2E}/no-javascript.test.ts`, ''],
    ...ALL_PAGES_TESTS.map((file) => [file, ''] as const),
  ]),
  examplePages: new Map([
    ['planet-table', '/demos/table'],
    ['tall-page', '/examples/tall-page'],
  ]),
  pageTypes: ['/', '/guide'],
};

/** The tests in a short form, such as `lists.test.ts [/page] (webkit)`. Chromium alone is not in the text. */
function select(changed: string[], also: ('firefox' | 'webkit')[] = []) {
  const { tests, ...others } = selectTests(changed, repo, also);
  const names = tests.map(({ file, page, browsers }) => {
    const more = browsers.join() === 'chromium' ? '' : ` (${browsers.join()})`;
    return `${file}${page ? ` [${page}]` : ''}${more}`;
  });
  return { names: names.sort(), ...others };
}

const pageTests = (...pages: string[]) =>
  pages.flatMap((page) => [
    `${E2E}/no-javascript.test.ts [${page}]`,
    `${E2E}/pages.test.ts [${page}]`,
  ]);
const all = (...lists: string[][]) => lists.flat().sort();
const libraryTests = [LIBRARY, HTMX_AND_TURBO].map((folder) => `${folder} (${THREE})`);

test('a file of the library runs its tests in three browsers, and the examples that use it', () => {
  const names = (file: string) => select([`packages/swarupa/src/${file}.ts`]).names;
  const example = (name: string) => `${E2E}/examples/${name}.test.ts`;
  assert.deepEqual(names('bind-group'), all([...libraryTests, example('size-form')]));
  assert.deepEqual(
    names('each'),
    all([...libraryTests, example('planet-table'), example('task-list')]),
  );
  // `bindGroup()` and `each()` import it.
  assert.deepEqual(
    names('signals'),
    all([...libraryTests, example('planet-table'), example('size-form'), example('task-list')]),
  );
  assert.deepEqual(names('types'), libraryTests);
});

test('a page runs its own tests, the tests of all pages, and the files with its address', () => {
  assert.deepEqual(
    select(['docs/site/guide/forms.md']).names,
    all(pageTests('/guide/forms'), ALL_PAGES_TESTS, [
      `${E2E}/examples/size-form.test.ts`,
      `${E2E}/menus.test.ts`,
    ]),
  );
});

test('the guide for htmx and Turbo also runs the test of its code', () => {
  const { names } = select(['docs/site/guide/htmx-and-turbo.md']);
  assert.ok(names.includes(`${HTMX_AND_TURBO}guide.test.ts (${THREE})`));
});

test('an example runs its test, the pages that show it, and the files with its name', () => {
  const textFiles = `${E2E}/text-files.test.ts`;
  assert.deepEqual(
    select(['examples/size-form/size-form.css']).names,
    all(pageTests('/guide/forms'), [
      `${E2E}/examples/size-form.test.ts`,
      `${E2E}/running-example.test.ts`,
      textFiles,
    ]),
  );
  assert.deepEqual(
    select(['examples/planet-table/planets.ts']).names,
    all(pageTests('/demos/table'), [
      `${E2E}/demos.test.ts`,
      `${E2E}/examples/planet-table.test.ts`,
      textFiles,
    ]),
  );
});

test('the shared layout runs one page of each type, its own tests, and the tests of all pages', () => {
  const layout = all(pageTests('/', '/guide'), SHARED_TESTS, ALL_PAGES_TESTS);
  for (const file of [
    'apps/docs/src/shell/site-footer.astro',
    'apps/docs/src/components/button.astro',
    'design/tokens.css',
    'docs/brand/favicon.svg',
    'apps/docs/src/content.config.ts',
  ]) {
    assert.deepEqual(select([file]).names, layout, file);
  }
  // This page contains the running examples, the tables, the charts and the report.
  assert.deepEqual(
    select(['apps/docs/src/features/docs/doc-page/doc-page.astro']).names,
    all(
      layout,
      ['benchmarks', 'problem-report', 'running-example', 'tables'].map(
        (name) => `${E2E}/${name}.test.ts`,
      ),
    ),
  );
});

test('a feature of the site runs its own tests and pages', () => {
  assert.deepEqual(
    select(['apps/docs/src/features/landing/landing-page/landing-page.astro']).names,
    all(pageTests('/', '/cities'), [`${E2E}/landing.test.ts`]),
  );
});

test('the recorded results run the pages that show them', () => {
  // The site imports the results through this package.
  assert.ok(select(['benchmarks/package.json']).names.includes(`${E2E}/benchmarks.test.ts`));
  assert.deepEqual(
    select(['benchmarks/results/signals.json']).names,
    all(pageTests('/more/numbers'), [`${E2E}/benchmarks.test.ts`, `${E2E}/text-files.test.ts`]),
  );
});

test('a changed test runs, and a deleted one does not', () => {
  assert.deepEqual(select([`${E2E}/landing.test.ts`]).names, [`${E2E}/landing.test.ts`]);
  assert.deepEqual(select([`${LIBRARY}lists.test.ts`]).names, [
    `${LIBRARY}lists.test.ts (${THREE})`,
  ]);
  assert.deepEqual(select([`${HTMX_AND_TURBO}turbo.test.ts`]).names, [
    `${HTMX_AND_TURBO}turbo.test.ts (${THREE})`,
  ]);
  // The tests with htmx and Turbo import it.
  assert.deepEqual(select([`${LIBRARY}library.ts`]).names, libraryTests);
  for (const file of ['server.ts', 'package.json']) {
    assert.deepEqual(select([`${HTMX_AND_TURBO}${file}`]).names, [`${HTMX_AND_TURBO} (${THREE})`]);
  }
  assert.deepEqual(select([`${E2E}/site.ts`]).names, [`${E2E}/`]);
  assert.deepEqual(select([`${E2E}/old.test.ts`]), {
    names: [],
    skipped: [],
    unknown: [],
    withoutTest: [`${E2E}/old.test.ts`],
  });
});

test('a new example without a test or a page is in the list of files without a test', () => {
  const file = 'examples/new-box/new-box.ts';
  assert.deepEqual(select([file]).withoutTest, [file]);
  // Another file of the same change has a test.
  assert.deepEqual(select([file, 'examples/size-form/index.html']).withoutTest, [file]);
});

test('the demos and the own pages come from their lists', () => {
  const own = select(['apps/docs/src/features/examples/own-page.astro']).names;
  assert.ok(own.includes(`${E2E}/pages.test.ts [/examples/tall-page]`));
  assert.ok(own.includes(`${E2E}/examples/tall-page.test.ts`));
  const demos = select(['apps/docs/src/features/demos/demo-page.astro']).names;
  assert.ok(demos.includes(`${E2E}/pages.test.ts [/demos/table]`));
  assert.ok(demos.includes(`${E2E}/examples/planet-table.test.ts`));
  // It reads the page with the answer to the booking.
  assert.ok(demos.includes(`${E2E}/whole-site.test.ts`));
});

test('a file that can affect everything, or that is not known, runs all tests', () => {
  const everything = all([`${E2E}/`], libraryTests);
  for (const file of [
    'pnpm-lock.yaml',
    'apps/docs/astro.config.ts',
    'apps/docs/cloudflare.config.ts',
  ]) {
    const expected = { names: everything, skipped: [], unknown: [], withoutTest: [] };
    assert.deepEqual(select([file]), expected, file);
  }
  assert.deepEqual(select(['new-tool.config.ts', 'apps/docs/new.ts']), {
    names: everything,
    skipped: [],
    unknown: ['new-tool.config.ts', 'apps/docs/new.ts'],
    withoutTest: [],
  });
});

test('a file that cannot affect a browser test selects nothing, and is in the list', () => {
  const files = [
    'README.md',
    '.github/workflows/check.yml',
    'apps/docs/src/lib/tagline.test.ts',
    'benchmarks/signals/main.ts',
    'docs/adr/0001-a.md',
    'packages/swarupa-lint/src/index.ts',
    'packages/swarupa/src/each.test.ts',
    'tests/old-browsers/main.ts',
  ];
  assert.deepEqual(select(files), { names: [], skipped: files, unknown: [], withoutTest: [] });
});

test('a browser can be added, and a test that is in two selections runs one time', () => {
  assert.deepEqual(
    select([`${E2E}/landing.test.ts`, `${LIBRARY}lists.test.ts`], ['firefox']).names,
    [`${E2E}/landing.test.ts (chromium,firefox)`, `${LIBRARY}lists.test.ts (${THREE})`],
  );
  const { tests } = selectTests(
    ['examples/size-form/index.html', 'examples/size-form/size-form.ts'],
    repo,
    [],
  );
  assert.equal(tests.length, 5);
  // Both files have the same reason.
  assert.deepEqual(tests[0]?.reasons, ['the example size-form']);
  // A full folder has each of its tests.
  assert.deepEqual(select([`${E2E}/landing.test.ts`, `${E2E}/site.ts`]).names, [`${E2E}/`]);
});

test('only the tests of the library need no site', () => {
  const needs = (file: string) => needsSite(selectTests([file], repo, []).tests);
  assert.equal(needs(`${LIBRARY}lists.test.ts`), false);
  assert.equal(needs(`${HTMX_AND_TURBO}turbo.test.ts`), false);
  assert.equal(needs(`${E2E}/landing.test.ts`), true);
});

test('the expression for Playwright finds the browser, the file and the page', () => {
  const grep = (changed: string[]) => new RegExp(grepOf(selectTests(changed, repo, []).tests));
  const example = grep(['examples/planet-table/planets.ts']);
  const pages = `${E2E}/pages.test.ts`;
  for (const [title, expected] of [
    [`chromium ${pages} /demos/table?planet=ar&sort=-diameter is correct at 320 px`, true],
    [`chromium ${pages} /demos/table is correct at 320 px`, true],
    [`chromium ${pages} /demos/tables is correct at 320 px`, false],
    [`chromium ${pages} /demos is correct at 320 px`, false],
    [`firefox ${pages} /demos/table is correct in each size`, false],
    [`chromium ${E2E}/examples/planet-table.test.ts a keyboard filters`, true],
    [`chromium ${E2E}/landing.test.ts a link to /demos/table works`, false],
  ] as const) {
    assert.equal(example.test(title), expected, title);
  }
  const library = grep([`${LIBRARY}library.ts`]);
  assert.ok(library.test(`webkit ${LIBRARY}lists.test.ts a row that moves`));
  assert.ok(!library.test(`webkit ${pages} / is correct in each size`));
});
