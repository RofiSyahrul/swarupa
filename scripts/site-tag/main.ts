/**
 * Examine if a Git tag can deploy the site. The tag does not need to exist.
 * It needs the full history, and `gh` with a login or `GH_TOKEN`.
 * Usage: node scripts/site-tag/main.ts swarupa-docs@<version> [<commit>]
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { findProblems } from './rules.ts';

const run = (command: string, ...args: string[]) =>
  execFileSync(command, args, { encoding: 'utf8' }).trim();
const git = (...args: string[]) => run('git', ...args);

const [tag, ref = 'HEAD'] = process.argv.slice(2);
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

function contains(other: string): boolean {
  const { status, stderr } = spawnSync('git', ['merge-base', '--is-ancestor', other, commit]);
  if (status !== 0 && status !== 1) throw new Error(`Git cannot compare ${other}: ${stderr}`);
  return status === 0;
}

const runs = 'repos/{owner}/{repo}/actions/workflows/check.yml/runs';
const problems = findProblems({
  tag,
  commit,
  version: JSON.parse(git('show', `${commit}:apps/docs/package.json`)).version,
  changelog: git('show', `${commit}:apps/docs/CHANGELOG.md`),
  checks: JSON.parse(
    run('gh', 'api', `${runs}?event=push&branch=main&head_sha=${commit}`, '--jq', '.workflow_runs'),
  ),
  tags,
  contains,
});

for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
else console.log(`✓ ${tag} can deploy ${commit}`);
