/** The code that recorded results belong to. */
import { execFileSync, spawnSync } from 'node:child_process';

const MEASURED = ['benchmarks', 'packages/swarupa', 'pnpm-lock.yaml', ':!benchmarks/results'];

const git = (repo: string, ...args: string[]) =>
  execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();

export const currentCommit = (repo: string): string => git(repo, 'rev-parse', 'HEAD');

/**
 * Throws if a later reader cannot find the measured code from the commit in the results. `commit` is
 * the one at the start of the run.
 */
export function checkCode(repo: string, commit = currentCommit(repo)): void {
  const changes = git(repo, 'status', '--porcelain', '--', ...MEASURED);
  if (changes) {
    throw new Error(`Commit these changes before --record, or remove them:\n${changes}`);
  }
  if (commit !== currentCommit(repo)) {
    throw new Error(`HEAD changed during the run. It was ${commit}`);
  }
  const onMain = ['merge-base', '--is-ancestor', 'HEAD', 'origin/main'];
  const { status, stderr } = spawnSync('git', onMain, { cwd: repo, encoding: 'utf8' });
  if (status === 1) {
    throw new Error(
      '--record needs a commit of main, because a squash merge removes the commits of a branch. HEAD is not on origin/main. If main has it, run `git fetch origin`',
    );
  }
  if (status !== 0) throw new Error(`Git cannot compare HEAD with origin/main:\n${stderr}`);
}
