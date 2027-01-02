/** Read the files of the repo for the rules. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEMOS } from 'swarupa-docs/demos';
import { OWN_PAGES } from 'swarupa-docs/own-pages';
import { PAGE_TYPES } from 'swarupa-docs/page-types';
import type { Repo } from './rules.ts';

export const root = join(import.meta.dirname, '..', '..');

/** The output of a Git command that has one path after the other. */
export const gitPaths = (...args: string[]): string[] =>
  execFileSync('git', [...args, '-z'], { cwd: root, encoding: 'utf8' })
    .split('\0')
    .filter(Boolean);

/** The files that Git has or will have. A deleted file can still be in its list. */
export const listFiles = (...patterns: string[]): string[] =>
  gitPaths('ls-files', '--cached', '--others', '--exclude-standard', ...patterns).filter((file) =>
    existsSync(join(root, file)),
  );

export function readRepo(): Repo {
  const files = listFiles(
    'packages/swarupa/src/*.ts',
    'packages/swarupa/e2e/*.ts',
    'tests/htmx-and-turbo/*.ts',
    'apps/docs/e2e/*.ts',
    'docs/site/*.md',
    'examples/*.ts',
  );
  return {
    files: new Map(files.map((file) => [file, readFileSync(join(root, file), 'utf8')])),
    examplePages: new Map([...DEMOS, ...OWN_PAGES].map(({ example, path }) => [example, path])),
    pageTypes: PAGE_TYPES,
  };
}
