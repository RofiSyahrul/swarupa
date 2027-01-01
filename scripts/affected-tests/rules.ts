/** The rules that select the browser tests for a list of changed files. */
import { matchesGlob, posix } from 'node:path';
import { linkTargets } from '../docs-check/markdown.ts';

export const BROWSERS = ['chromium', 'firefox', 'webkit'] as const;
export type Browser = (typeof BROWSERS)[number];

export interface Repo {
  /** The text of each script of the library and the examples, each page in `docs/site/`, and each browser test. */
  files: ReadonlyMap<string, string>;
  /** The addresses outside the documentation that show an example, by the name of its folder. */
  examplePages: ReadonlyMap<string, readonly string[]>;
  /** One page of each type. */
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

const siteTests = (...names: string[]): Target[] =>
  names.map((name) => ({ file: `${SITE_TESTS}${name}.test.ts` }));
const pageTests = (pages: readonly string[]): Target[] =>
  pages.flatMap((page) => siteTests('pages', 'no-javascript').map(({ file }) => ({ file, page })));
const exampleTests = (names: readonly string[]) =>
  siteTests(...names.map((name) => `examples/${name}`));

/** The short tests that read all pages, or many of them. */
const ALL_PAGES_TESTS = siteTests('code', 'commands', 'index-pages', 'text-files', 'whole-site');
const EVERYTHING: Target[] = [{ file: SITE_TESTS }, { file: LIBRARY_TESTS }];

const sharedLayout = (repo: Repo) => [
  ...pageTests(repo.pageTypes),
  ...siteTests('menus', 'shell', 'transitions'),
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

/** The test files that contain the address of a page. */
const testsWithAddress = ({ files }: Repo, address: string): Target[] =>
  [...files]
    .filter(
      ([file, text]) =>
        file.startsWith(SITE_TESTS) &&
        file.endsWith('.test.ts') &&
        ["'", '#', '?'].some((end) => text.includes(`'${address}${end}`)),
    )
    .map(([file]) => ({ file }));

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
  'benchmarks/*.{ts,json}',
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
  'tests/**',
];

/** A file can match more than one rule. Its tests are then the tests of all these rules. */
export const RULES: Rule[] = [
  {
    files: [
      'apps/docs/package.json',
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
    select: (file, repo) => [{ file: LIBRARY_TESTS }, ...exampleTests(relatedExamples(repo, file))],
  },
  {
    files: ['packages/swarupa/e2e/**/*.test.ts', 'apps/docs/e2e/**/*.test.ts'],
    reason: 'a changed test',
    select: (file) => [{ file }],
  },
  {
    files: ['packages/swarupa/e2e/!(*.test.ts)'],
    reason: 'the helpers of the tests of the library',
    select: () => [{ file: LIBRARY_TESTS }],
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
    files: ['examples/*/**'],
    reason: (file) => `the example ${exampleOf(file)}`,
    select: (file, repo) => [
      ...exampleTests([exampleOf(file)]),
      ...pageTests(pagesWithLink(repo, `examples/${exampleOf(file)}`)),
      ...pageTests(repo.examplePages.get(exampleOf(file)) ?? []),
    ],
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
    files: ['benchmarks/results/**'],
    reason: 'the recorded results',
    select: (file, repo) => [
      ...siteTests('benchmarks', 'text-files'),
      ...pageTests(pagesWithLink(repo, file)),
    ],
  },
  {
    files: [
      'apps/docs/{astro,cloudflare}.config.ts',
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
    files: [
      'apps/docs/src/content.config.ts',
      'apps/docs/src/features/docs/*',
      'apps/docs/src/lib/{doc-pages,functions,highlight,load-doc-pages,section-pages}.ts',
      'apps/docs/src/pages/*.ts',
    ],
    reason: 'the content of all pages',
    select: () => ALL_PAGES_TESTS,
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
    select: () => [
      ...siteTests('demos'),
      ...exampleTests(['booking-form', 'planet-table', 'task-board']),
      ...pageTests(['/demos', '/demos/form', '/demos/table', '/demos/tasks']),
    ],
  },
  {
    files: [
      'apps/docs/src/features/examples/**',
      'apps/docs/src/lib/own-pages.ts',
      'apps/docs/src/pages/examples/**',
    ],
    reason: 'the examples with their own page',
    select: () => [
      ...siteTests('own-pages'),
      ...exampleTests(['contact-form', 'page-header', 'reading-page', 'user-search']),
      ...pageTests(['/examples', '/examples/page-header', '/examples/reading-page']),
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
  const others = changed.filter((file) => !skipped.includes(file));
  const unknown = others.filter((file) => !RULES.some(({ files }) => matches(file, files)));
  const found = new Map<string, Target & { reasons: Set<string> }>();
  const add = (reason: string, targets: Target[]) => {
    for (const target of targets) {
      const key = `${target.file} ${target.page ?? ''}`;
      const entry = found.get(key) ?? { ...target, reasons: new Set() };
      entry.reasons.add(reason);
      found.set(key, entry);
    }
  };

  for (const file of others) {
    for (const { files, reason, select } of RULES) {
      if (!matches(file, files)) continue;
      add(typeof reason === 'string' ? reason : reason(file), select(file, repo));
    }
  }
  for (const file of unknown) add(`the unknown file ${file}`, EVERYTHING);

  const targets = [...found.values()];
  const isInFolder = ({ file }: Target) =>
    targets.some(
      (other) => other.file.endsWith('/') && file !== other.file && file.startsWith(other.file),
    );
  const tests = targets
    // A deleted test cannot run.
    .filter(({ file }) => file.endsWith('/') || repo.files.has(file))
    .filter((target) => !isInFolder(target))
    .map(({ reasons, ...target }): SelectedTest => {
      const isLibrary = target.file.startsWith(LIBRARY_TESTS);
      const browsers = BROWSERS.filter(
        (browser) => isLibrary || browser === 'chromium' || also.includes(browser),
      );
      return { ...target, browsers, reasons: [...reasons] };
    });
  return { tests, skipped, unknown };
}

/** The tests of the library open no page of the site. */
export const needsSite = (tests: readonly SelectedTest[]) =>
  tests.some(({ file }) => !file.startsWith(LIBRARY_TESTS));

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
