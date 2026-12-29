/**
 * Examine if a Git tag can deploy the site. With `--pushed`, the tag must be on GitHub already.
 * It needs the full history, and `gh` with a login or `GH_TOKEN`.
 * Usage: node scripts/site-tag/main.ts swarupa-docs@<version> [<commit>] [--pushed]
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { findProblems } from './rules.ts';

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: 'utf8' }).trim();
const git = (...args: string[]) => run('git', ...args);

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { pushed: { type: 'boolean', default: false } },
});
const [tag, ref = 'HEAD'] = positionals;
if (!tag) throw new Error('Give the tag, such as swarupa-docs@1.0.0');
const commit = git('rev-parse', '--verify', `${ref}^{commit}`);

// A local tag can be old, so the list comes from GitHub.
const remoteTags = git('ls-remote', '--refs', 'origin', 'refs/tags/swarupa-docs@*')
  .split('\n')
  .filter(Boolean)
  .map((line) => line.split('\t') as [object: string, name: string]);
// A tag can be on a commit that is not on `main`. The comparison needs this commit too.
if (remoteTags.length > 0)
  git('fetch', '--quiet', 'origin', ...remoteTags.map(([object]) => object));
const tags = new Map(
  remoteTags.map(([object, name]) => [
    name.replace('refs/tags/', ''),
    git('rev-parse', `${object}^{commit}`),
  ]),
);

/** Reads a file of the commit. A commit from before this rule has no changelog. */
function readFile(path: string): string {
  const isThere = git('ls-tree', '--full-tree', '--name-only', commit, path) !== '';
  return isThere ? git('show', `${commit}:${path}`) : '';
}

function contains(other: string): boolean {
  const { status, stderr } = spawnSync('git', ['merge-base', '--is-ancestor', other, commit]);
  if (status !== 0 && status !== 1) throw new Error(`Git cannot compare ${other}: ${stderr}`);
  return status === 0;
}

const runs = 'repos/{owner}/{repo}/actions/workflows/check.yml/runs';
const problems = findProblems({
  tag,
  commit,
  version: JSON.parse(readFile('apps/docs/package.json')).version,
  changelog: readFile('apps/docs/CHANGELOG.md'),
  checks: JSON.parse(
    run('gh', 'api', `${runs}?event=push&branch=main&head_sha=${commit}`, '--jq', '.workflow_runs'),
  ),
  tags,
  isPushed: values.pushed,
  contains,
});

for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
else console.log(`✓ ${tag} can deploy ${commit}`);
