/**
 * Run only the browser tests that the changes since `origin/main` can affect.
 * Usage: node scripts/affected-tests/main.ts [--also firefox] [--also webkit] [--list]
 *
 * `--also` adds a browser to the tests that run only in Chromium. `--list` prints the tests, and runs
 * nothing.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { gitPaths, readRepo, root } from './repo.ts';
import { type Browser, grepOf, needsSite, selectTests } from './rules.ts';

const { values } = parseArgs({
  options: {
    also: { type: 'string', multiple: true, default: [] },
    list: { type: 'boolean', default: false },
  },
});

function toBrowser(name: string): Browser {
  if (name === 'firefox' || name === 'webkit') return name;
  throw new Error(`--also needs "firefox" or "webkit", and not "${name}"`);
}

function run(args: string[], env: NodeJS.ProcessEnv = {}) {
  const { error, status } = spawnSync('pnpm', args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
  if (error) throw error;
  if (status !== 0) process.exit(status ?? 1);
}

const linesOf = (files: string[]) => files.map((file) => `  ${file}`).join('\n');

const also = values.also.map(toBrowser);
// Later commits on `main` are not a part of the change.
const base = execFileSync('git', ['merge-base', 'origin/main', 'HEAD'], {
  cwd: root,
  encoding: 'utf8',
}).trim();
const changed = new Set([
  // With both names of a renamed file.
  ...gitPaths('diff', '--name-only', '--no-renames', base),
  ...gitPaths('ls-files', '--others', '--exclude-standard'),
]);
const { tests, skipped, unknown, withoutTest } = selectTests([...changed], readRepo(), also);

console.log(
  `Changed files since ${base.slice(0, 7)}, the last common commit with origin/main: ${changed.size}`,
);
if (skipped.length > 0) {
  console.log(`\nThese files cannot affect a browser test:\n${linesOf(skipped)}`);
}
if (unknown.length > 0) {
  console.warn(
    `\n! scripts/affected-tests/rules.ts does not know these files, so all tests run:\n${linesOf(unknown)}`,
  );
}
if (withoutTest.length > 0) {
  console.warn(`\n! No browser test exists for these files:\n${linesOf(withoutTest)}`);
}
if (tests.length === 0) {
  console.log(
    withoutTest.length > 0 ? '\nNo test is left to run.' : '\nNo change can affect a browser test.',
  );
  process.exit();
}

console.log('\nSelected tests:');
for (const { file, page, browsers, reasons } of tests) {
  console.log(
    `  ${file}${page ? ` for ${page}` : ''} (${browsers.join(', ')}): ${reasons.join(', ')}`,
  );
}
if (values.list) process.exit();

run(['build']);
const hasSite = needsSite(tests);
if (hasSite) run(['build:docs']);
run(
  // Without the site, Playwright must not load the tests that read its build.
  [
    'exec',
    'playwright',
    'test',
    ...(hasSite ? [] : ['packages/swarupa/e2e/']),
    '--grep',
    grepOf(tests),
  ],
  hasSite ? {} : { WITHOUT_SITE: '1' },
);
