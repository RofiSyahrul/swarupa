/**
 * Check the specs, the ADRs, the API pages, the examples, the components, the README files and the
 * links in all Markdown files.
 * Usage: node scripts/docs-check/main.ts
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEMOS } from 'swarupa-docs/demos';
import { sitePages } from 'swarupa-docs/site-pages';
import { checkApiPages } from './api-pages.ts';
import { checkComponents, TEXT_COMPONENTS } from './components.ts';
import { checkExamples } from './examples.ts';
import { checkReadmes } from './readmes.ts';
import { checkDocs } from './rules.ts';

const README_EXAMPLES = new Map([
  ['README.md', 'click-counter'],
  ['packages/swarupa/README.md', 'name-field'],
]);
const root = join(import.meta.dirname, '..', '..');

/** The files that Git has or will have. A deleted file can still be in its list. */
const listFiles = (...patterns: string[]) =>
  execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z', ...patterns],
    { cwd: root, encoding: 'utf8' },
  )
    .split('\0')
    .filter((file) => file && existsSync(join(root, file)));

const files = listFiles('*.md');
// A static import would check the types of the library without those of a browser.
const library = pathToFileURL(join(root, 'packages', 'swarupa', 'src', 'index.ts'));
const functions = Object.keys(await import(library.href));

const readAll = (paths: string[]) =>
  new Map(paths.map((file) => [file, readFileSync(join(root, file), 'utf8')]));
const docs = readAll(files);
const exists = (path: string) => existsSync(join(root, path));
const examples = readAll(listFiles('examples/', 'apps/docs/e2e/examples/'));
const problems = [
  ...checkDocs(docs, exists),
  ...checkReadmes(docs, {
    exists,
    examples,
    sitePaths: sitePages([]).map(({ path }) => path),
    shown: README_EXAMPLES,
  }),
  ...(await checkExamples(
    docs,
    examples,
    DEMOS.map(({ example }) => example),
  )),
  ...(await checkApiPages(docs, functions)),
  ...checkComponents(docs, TEXT_COMPONENTS),
];

for (const { file, message } of problems) console.error(`${file}: ${message}`);
if (problems.length > 0) process.exitCode = 1;
else console.log(`✓ ${files.length} Markdown files are correct`);
