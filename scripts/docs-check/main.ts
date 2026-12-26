/**
 * Check the specs, the ADRs, the API pages, the examples and the links in all Markdown files.
 * Usage: node scripts/docs-check/main.ts
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkApiPages } from './api-pages.ts';
import { checkExamples } from './examples.ts';
import { checkDocs } from './rules.ts';

/** #18 writes these pages, and then deletes this list. */
const WITHOUT_PAGE = [
  'bindAttr',
  'bindClass',
  'bindInput',
  'bindStyle',
  'bindText',
  'computed',
  'delegate',
  'each',
  'effect',
  'exposeProp',
  'flush',
  'getJson',
  'on',
  'onCleanup',
  'onVisible',
  'readAttr',
  'readFromParent',
  'shareWithChildren',
  'signal',
  'untracked',
];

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

const docs = new Map(files.map((file) => [file, readFileSync(join(root, file), 'utf8')]));
const problems = [
  ...checkDocs(docs, (path) => existsSync(join(root, path))),
  ...(await checkExamples(docs, listFiles('examples/', 'apps/docs/e2e/examples/'))),
  ...(await checkApiPages(docs, functions, WITHOUT_PAGE)),
];

for (const { file, message } of problems) console.error(`${file}: ${message}`);
if (problems.length > 0) process.exitCode = 1;
else console.log(`✓ ${files.length} Markdown files are correct`);
