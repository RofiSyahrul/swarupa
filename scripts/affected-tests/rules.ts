/** The rules that select the browser tests for a list of changed files. */
import { matchesGlob, posix } from 'node:path';
import { linkTargets } from '../docs-check/markdown.ts';

const BROWSERS = ['chromium', 'firefox', 'webkit'] as const;
export type Browser = (typeof BROWSERS)[number];

export interface Repo {
  /** The text of each script of the library and the examples, each page in `docs/site/`, and each browser test. */
  files: ReadonlyMap<string, string>;
  /** The addresses of the demos and the own pages, by the name of the folder of the example. */
  examplePages: ReadonlyMap<string, string>;
  pageTypes: readonly string[];
}

/** The tests of a file or a folder. With `page`, only the tests whose name starts with this address. */
interface Target {
  file: string;
  page?: string;
}

export interface SelectedTest extends Target {
  browsers: Browser[];
  reasons: string[];
}

interface Rule {
  files: string[];
  reason: string | ((file: string) => string);
  select(file: string, repo: Repo): Target[];
}

const SITE_TESTS = 'apps/docs/e2e/';
const LIBRARY_TESTS = 'packages/swarupa/e2e/';
const HTMX_AND_TURBO_TESTS = 'tests/htmx-and-turbo/';
/** The folders whose tests open no page of the site. They run in three browsers. */
export const TESTS_WITHOUT_SITE = [LIBRARY_TESTS, HTMX_AND_TURBO_TESTS];
const LIBRARY = 'packages/swarupa/src/';
const PAGES = 'docs/site/';
const INDEX = `${LIBRARY}index.ts`;

const MARKDOWN = /\.md$/;
const END_SLASH = /\/$/;
/** Without `import type`, because a type does not change the code in the browser. */
const IMPORTED = /^(?:import|export) (?!type\b)(?:[^;']*\bfrom )?'(\.\/[^']+)'/gm;
const EXPORTED = /export \{([^}]*)\} from '(\.\/[^']+)'/g;
const USED = /import \{([^}]*)\} from 'swarupa'/g;
const SPECIAL = /[.*+?^${}()|[\]\\]/g;

const isFolder = ({ file }: Target) => file.endsWith('/');
const siteTests = (...names: string[]): Target[] =>
  names.map((name) => ({ file: `${SITE_TESTS}${name}.test.ts` }));
const pageTests = (pages: readonly string[]): Target[] =>
  pages.flatMap((page) => siteTests('pages', 'no-javascript').map(({ file }) => ({ file, page })));
const exampleTests = (names: readonly string[]) =>
  siteTests(...names.map((name) => `examples/${name}`));

const examplePageTests = (
  { examplePages }: Repo,
  isSelected: (name: string, page: string) => boolean,
): Target[] =>
  pageTests([...examplePages].filter((entry) => isSelected(...entry)).map(([, page]) => page));

/** The tests of the examples that have a page in a folder of the site, and of these pages. */
const testsInFolder = (repo: Repo, folder: string): Target[] => [
  ...exampleTests(
    [...repo.examplePages].filter(([, page]) => page.startsWith(folder)).map(([name]) => name),
  ),
  ...examplePageTests(repo, (_, page) => page.startsWith(folder)),
];

/** The short tests that read all pages, or many of them. */
const ALL_PAGES_TESTS = siteTests('code', 'commands', 'index-pages', 'text-files', 'whole-site');
const TARGETS_WITHOUT_SITE: Target[] = TESTS_WITHOUT_SITE.map((file) => ({ file }));
const EVERYTHING: Target[] = [{ file: SITE_TESTS }, ...TARGETS_WITHOUT_SITE];
const needsNoSite = ({ file }: Target) =>
  TESTS_WITHOUT_SITE.some((folder) => file.startsWith(folder));

const sharedLayout = (repo: Repo) => [
  ...pageTests(repo.pageTypes),
  ...siteTests('menus', 'shell', 'transitions'),
  ...ALL_PAGES_TESTS,
];

const exampleOf = (file: string) => file.split('/')[1] ?? '';
const addressOf = (file: string) => `/${file.slice(PAGES.length).replace(MARKDOWN, '')}`;
const namesIn = (list: string) => list.split(',').map((name) => name.trim());

/** The addresses of the pages of the documentation that link to `path`. */
const pagesWithLink = ({ files }: Repo, path: string) =>
  [...files]
    .filter(([file, text]) => {
      if (!file.startsWith(PAGES)) return false;
      return linkTargets(file, text).some((target) => target.replace(END_SLASH, '') === path);
    })
    .map(([file]) => addressOf(file));

const testsWithText = ({ files }: Repo, hasText: (text: string) => boolean): Target[] =>
  [...files]
    .filter(
      ([file, text]) => file.startsWith(SITE_TESTS) && file.endsWith('.test.ts') && hasText(text),
    )
    .map(([file]) => ({ file }));

/** The test files that contain the address of a page. */
const testsWithAddress = (repo: Repo, address: string) =>
  testsWithText(repo, (text) => ["'", '#', '?'].some((end) => text.includes(`'${address}${end}`)));

/** The test files that contain the name of an example, such as `'save-button.ts'`. */
const testsWithExample = (repo: Repo, name: string) => {
  const fullName = new RegExp(`(?<![\\w-])${name}(?![\\w-])`);
  return testsWithText(repo, (text) => fullName.test(text));
};

/** The examples that import a function whose code uses the changed file of the library. */
function relatedExamples({ files }: Repo, changed: string): string[] {
  const uses = (file: string, seen = new Set<string>()): boolean => {
    if (file === changed) return true;
    if (seen.has(file)) return false;
    seen.add(file);
    return [...(files.get(file) ?? '').matchAll(IMPORTED)].some(([, path = '']) =>
      uses(posix.join(LIBRARY, path), seen),
    );
  };
  const functions = new Set(
    [...(files.get(INDEX) ?? '').matchAll(EXPORTED)]
      .filter(([, , path = '']) => changed === INDEX || uses(posix.join(LIBRARY, path)))
      .flatMap(([, list = '']) => namesIn(list)),
  );
  const isRelated = (text: string) =>
    [...text.matchAll(USED)].some(([, list = '']) =>
      namesIn(list).some((name) => functions.has(name)),
    );
  return [...files]
    .filter(([file, text]) => file.startsWith('examples/') && isRelated(text))
    .map(([file]) => exampleOf(file));
}

/** These files cannot affect a browser test. They come before all other rules. */
export const WITHOUT_EFFECT = [
  '**/.gitkeep',
  '*.md',
  '.changeset/**',
  '.claude/**',
  '.editorconfig',
  '.github/**',
  '.gitignore',
  'LICENSE',
  'apps/docs/{live,redirect}/**',
  'apps/docs/CHANGELOG.md',
  'apps/docs/src/**/*.test.ts',
  'benchmarks/*.ts',
  'benchmarks/tsconfig.json',
  'benchmarks/{e2e,enhancers,shared,signals}/**',
  'biome-plugins/**',
  'biome.json',
  'docs/*.md',
  'docs/{adr,agents,specs}/**',
  'knip.jsonc',
  'lefthook.yml',
  'packages/swarupa-{lint,testing}/**',
  'packages/swarupa/*.md',
  'packages/swarupa/src/**/*.test.ts',
  'packages/swarupa/src/testing/**',
  'scripts/!(build)/**',
  'scripts/*.ts',
  'tests/{old-browsers,package}/**',
];

/** A file can match more than one rule. Its tests are then the tests of all these rules. */
export const RULES: Rule[] = [
  {
    files: [
      'apps/docs/package.json',
      'apps/docs/{astro,cloudflare}.config.ts',
      'package.json',
      'packages/swarupa/{package,tsconfig}.json',
      'playwright.config.ts',
      'pnpm-{lock,workspace}.yaml',
      'scripts/build/**',
      'tsconfig.json',
    ],
    reason: (file) => `${file} can affect all tests`,
    select: () => EVERYTHING,
  },
  {
    files: ['packages/swarupa/src/**'],
    reason: 'the library',
    select: (file, repo) => [...TARGETS_WITHOUT_SITE, ...exampleTests(relatedExamples(repo, file))],
  },
  {
    files: [
      'packages/swarupa/e2e/**/*.test.ts',
      'apps/docs/e2e/**/*.test.ts',
      'tests/htmx-and-turbo/*.test.ts',
    ],
    reason: 'a changed test',
    select: (file) => [{ file }],
  },
  {
    files: ['packages/swarupa/e2e/!(*.test.ts)'],
    reason: 'the helpers of the tests of the library',
    // The tests with htmx and Turbo import them too.
    select: () => TARGETS_WITHOUT_SITE,
  },
  {
    files: ['tests/htmx-and-turbo/!(*.test.ts)'],
    reason: 'the helpers of the tests with htmx and Turbo',
    select: () => [{ file: HTMX_AND_TURBO_TESTS }],
  },
  {
    files: ['apps/docs/e2e/!(*.test.ts)'],
    reason: 'the helpers of the tests of the site',
    select: () => [{ file: SITE_TESTS }],
  },
  {
    files: ['docs/site/**'],
    reason: (file) => `the page ${addressOf(file)}`,
    select: (file, repo) => [
      ...pageTests([addressOf(file)]),
      ...ALL_PAGES_TESTS,
      ...testsWithAddress(repo, addressOf(file)),
    ],
  },
  {
    files: ['docs/site/guide/htmx-and-turbo.md'],
    reason: 'the code of the guide for htmx and Turbo',
    select: () => [{ file: `${HTMX_AND_TURBO_TESTS}guide.test.ts` }],
  },
  {
    files: ['examples/*/**'],
    reason: (file) => `the example ${exampleOf(file)}`,
    select: (file, repo) => {
      const example = exampleOf(file);
      const pages = [
        ...pageTests(pagesWithLink(repo, `examples/${example}`)),
        ...examplePageTests(repo, (name) => name === example),
      ];
      return [
        ...exampleTests([example]),
        ...testsWithExample(repo, example),
        ...pages,
        // The text files have the code of each example that a page shows.
        ...(pages.length > 0 ? siteTests('text-files') : []),
      ];
    },
  },
  {
    files: ['examples/city-filter/**', 'apps/docs/src/features/landing/**'],
    reason: 'the landing page',
    select: () => [...siteTests('landing'), ...pageTests(['/', '/cities'])],
  },
  {
    files: ['examples/*.json'],
    reason: 'the config of the examples',
    select: () => [{ file: `${SITE_TESTS}examples/` }],
  },
  {
    // The site imports the results through this package.
    files: ['benchmarks/results/**', 'benchmarks/package.json'],
    reason: 'the recorded results',
    select: (file, repo) => [
      ...siteTests('benchmarks', 'text-files'),
      ...pageTests(pagesWithLink(repo, file)),
    ],
  },
  {
    files: [
      'apps/docs/tsconfig.json',
      'apps/docs/src/*.ts',
      'apps/docs/src/{components,lib,shell}/**',
      'apps/docs/src/features/docs/*',
      'apps/docs/src/features/docs/{doc-page,page-menu,section-menu}/**',
      'apps/docs/src/pages/*',
      'apps/docs/src/pages/social/**',
      'design/**',
      'docs/brand/**',
    ],
    reason: 'the shared layout',
    select: (_, repo) => sharedLayout(repo),
  },
  {
    // This page contains the components of the next rules.
    files: ['apps/docs/src/features/docs/doc-page/**'],
    reason: 'the page of the documentation',
    select: () => siteTests('benchmarks', 'problem-report', 'running-example', 'tables'),
  },
  {
    files: ['apps/docs/src/middleware.ts', 'apps/docs/src/lib/headers.ts'],
    reason: 'the headers',
    select: () => siteTests('headers'),
  },
  {
    files: ['apps/docs/src/components/command-tabs/**', 'apps/docs/src/lib/tabs.*'],
    reason: 'the tabs',
    select: () => siteTests('commands', 'running-example'),
  },
  {
    files: ['apps/docs/src/features/docs/benchmark-results/**'],
    reason: 'the charts of the results',
    select: () => [...siteTests('benchmarks', 'text-files'), ...pageTests(['/more/benchmarks'])],
  },
  {
    files: ['apps/docs/src/features/docs/problem-report/**'],
    reason: 'the report of a problem',
    select: () => [...siteTests('problem-report'), ...pageTests(['/guide/forms'])],
  },
  {
    files: ['apps/docs/src/features/docs/running-example/**', 'apps/docs/src/lib/examples.ts'],
    reason: 'the running examples',
    select: () => [
      ...siteTests('running-example'),
      { file: `${SITE_TESTS}examples/` },
      ...pageTests(['/guide/forms', '/api/page/each']),
    ],
  },
  {
    files: ['apps/docs/src/features/docs/sticky-table/**'],
    reason: 'the tables',
    select: () => [...siteTests('tables'), ...pageTests(['/more/comparison', '/guide/forms'])],
  },
  {
    files: [
      'apps/docs/src/features/demos/**',
      'apps/docs/src/lib/demos.ts',
      'apps/docs/src/pages/demos/**',
    ],
    reason: 'the demos',
    select: (_, repo) => [
      // `whole-site` reads the answer to the booking, which is not in the list of pages.
      ...siteTests('demos', 'whole-site'),
      ...testsInFolder(repo, '/demos/'),
      ...pageTests(['/demos']),
    ],
  },
  {
    files: [
      'apps/docs/src/features/examples/**',
      'apps/docs/src/lib/own-pages.ts',
      'apps/docs/src/pages/examples/**',
    ],
    reason: 'the examples with their own page',
    select: (_, repo) => [
      ...siteTests('own-pages'),
      // These two use a route of the site.
      ...exampleTests(['contact-form', 'user-search']),
      ...testsInFolder(repo, '/examples/'),
      ...pageTests(['/examples']),
    ],
  },
  {
    files: ['apps/docs/src/features/not-found/**'],
    reason: 'the page for a missing address',
    select: () => [...siteTests('whole-site'), ...pageTests(['/404'])],
  },
];

const matches = (file: string, globs: readonly string[]) =>
  globs.some((glob) => matchesGlob(file, glob));

/** The tests for the changed files. `also` adds browsers to the tests that run only in Chromium. */
export function selectTests(changed: readonly string[], repo: Repo, also: readonly Browser[]) {
  const skipped = changed.filter((file) => matches(file, WITHOUT_EFFECT));
  const unknown: string[] = [];
  const withoutTest: string[] = [];
  const found = new Map<string, Target & { reasons: Set<string> }>();

  for (const file of changed.filter((one) => !skipped.includes(one))) {
    const rules = RULES.filter(({ files }) => matches(file, files));
    if (rules.length === 0) unknown.push(file);
    const selected =
      rules.length === 0
        ? EVERYTHING.map((target) => ({ target, reason: `the unknown file ${file}` }))
        : rules.flatMap(({ reason, select }) =>
            select(file, repo).map((target) => ({
              target,
              reason: typeof reason === 'string' ? reason : reason(file),
            })),
          );
    // A deleted test cannot run, and a new example can be without one.
    const existing = selected.filter(
      ({ target }) => isFolder(target) || repo.files.has(target.file),
    );
    if (existing.length === 0) withoutTest.push(file);
    for (const { target, reason } of existing) {
      const key = `${target.file} ${target.page ?? ''}`;
      const entry = found.get(key) ?? { ...target, reasons: new Set() };
      entry.reasons.add(reason);
      found.set(key, entry);
    }
  }

  const folders = [...found.values()].filter(isFolder);
  const tests = [...found.values()]
    .filter(
      ({ file }) => !folders.some((other) => file !== other.file && file.startsWith(other.file)),
    )
    .map(({ reasons, ...target }): SelectedTest => {
      const browsers = BROWSERS.filter(
        (browser) => needsNoSite(target) || browser === 'chromium' || also.includes(browser),
      );
      return { ...target, browsers, reasons: [...reasons] };
    });
  return { tests, skipped, unknown, withoutTest };
}

export const needsSite = (tests: readonly SelectedTest[]) =>
  tests.some((target) => !needsNoSite(target));

const escapeText = (text: string) => text.replace(SPECIAL, '\\$&');

/** The expression for `--grep`. Playwright compares it with "<browser> <file> <name of the test>". */
export const grepOf = (tests: readonly SelectedTest[]): string =>
  tests
    .map(({ file, page, browsers }) => {
      const path = `${escapeText(file)}${file.endsWith('/') ? '' : ' '}`;
      // The address of a page in the build can have a query.
      const name = page ? `${escapeText(page)}(\\?\\S*)? ` : '';
      return `^(${browsers.join('|')}) ${path}${name}`;
    })
    .join('|');
