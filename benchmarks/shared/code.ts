/** The code that recorded results belong to. */
import { execFileSync, spawnSync } from 'node:child_process';

const MEASURED = ['benchmarks', 'packages/swarupa', 'pnpm-lock.yaml', ':!benchmarks/results'];

const git = (repo: string, ...args: string[]) =>
  execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();

export const currentCommit = (repo: string): string => git(repo, 'rev-parse', 'HEAD');

/** Throws if a later reader cannot find the measured code from the commit in the results. */
export function checkCode(repo: string): void {
  const changes = git(repo, 'status', '--porcelain', '--', ...MEASURED);
  if (changes) {
    throw new Error(`Commit these changes before --record, or remove them:\n${changes}`);
  }
  const onMain = ['merge-base', '--is-ancestor', 'HEAD', 'origin/main'];
  const { status, stderr } = spawnSync('git', onMain, { cwd: repo, encoding: 'utf8' });
  if (status !== 0) {
    throw new Error(
      `--record needs a commit of main, but HEAD is not on origin/main. A squash merge removes the commits of a branch.\n${stderr}`,
    );
  }
}
