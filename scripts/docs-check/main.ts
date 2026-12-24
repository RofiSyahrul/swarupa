/**
 * Check the specs, the ADRs and the links in all Markdown files.
 * Usage: node scripts/docs-check/main.ts
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkDocs } from './rules.ts';

const root = join(import.meta.dirname, '..', '..');

const files = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '*.md'],
  { cwd: root, encoding: 'utf8' },
)
  .split('\0')
  .filter((file) => file && existsSync(join(root, file)));

const docs = new Map(files.map((file) => [file, readFileSync(join(root, file), 'utf8')]));
const problems = checkDocs(docs, (path) => existsSync(join(root, path)));

for (const { file, message } of problems) console.error(`${file}: ${message}`);
if (problems.length > 0) process.exitCode = 1;
else console.log(`✓ ${files.length} Markdown files are correct`);
