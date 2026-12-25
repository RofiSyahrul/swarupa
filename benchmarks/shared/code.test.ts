import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type TestContext, test } from 'node:test';
import { checkCode, currentCommit } from './code.ts';

// Git sets these for a hook, and each command would then use the repo of the hook.
for (const name of Object.keys(process.env)) {
  if (name.startsWith('GIT_')) delete process.env[name];
}

/** A repo with one commit, which is also on `origin/main`. */
function makeRepo(t: TestContext) {
  const repo = mkdtempSync(join(tmpdir(), 'swarupa-benchmarks-'));
  t.after(() => rmSync(repo, { recursive: true }));
  const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, encoding: 'utf8' });
  const write = (folder: string) => {
    mkdirSync(join(repo, folder), { recursive: true });
    writeFileSync(join(repo, folder, 'file.txt'), folder);
  };
  const commit = () => {
    git('add', '.');
    const author = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
    git(...author, '-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', 'A change');
  };
  git('init', '--quiet');
  write('docs');
  commit();
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  return { repo, git, write, commit };
}

test('a commit on origin/main can have recorded results', (t) => {
  checkCode(makeRepo(t).repo);
});

test('an older commit of origin/main can have recorded results', (t) => {
  const { repo, git, write, commit } = makeRepo(t);
  write('benchmarks');
  commit();
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git('checkout', '--quiet', 'HEAD^');
  checkCode(repo);
});

test('a commit that only a branch has is an error', (t) => {
  const { repo, write, commit } = makeRepo(t);
  write('benchmarks');
  commit();
  assert.throws(() => checkCode(repo), /not on origin\/main[\s\S]*git fetch origin/);
});

test('a different commit than at the start of the run is an error', (t) => {
  const { repo, git, write, commit } = makeRepo(t);
  const start = currentCommit(repo);
  write('benchmarks');
  commit();
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  assert.throws(() => checkCode(repo, start), /changed during the run/);
});

test('a repo without origin/main is an error with the message of Git', (t) => {
  const { repo, git } = makeRepo(t);
  git('update-ref', '-d', 'refs/remotes/origin/main');
  assert.throws(() => checkCode(repo), /origin\/main[\s\S]*fatal/);
});

test('a change without a commit in the measured code is an error with its path', (t) => {
  const { repo, write } = makeRepo(t);
  write('benchmarks/signals');
  assert.throws(() => checkCode(repo), /Commit these changes[\s\S]*benchmarks/);
});

test('recorded results can wait for their commit', (t) => {
  const { repo, write, commit, git } = makeRepo(t);
  write('benchmarks/signals');
  commit();
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  write('benchmarks/results');
  checkCode(repo);
});
