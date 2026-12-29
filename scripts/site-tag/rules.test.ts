import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findProblems, type SiteTag } from './rules.ts';

const commit = 'c0ffee1';
const changelog = (...versions: string[]) =>
  `# swarupa-docs\n${versions.map((version) => `\n## ${version}\n\n- A change.\n`).join('')}`;

/** A correct tag. Each test changes one part of it. */
const correct: SiteTag = {
  tag: 'swarupa-docs@1.1.0',
  commit,
  version: '1.1.0',
  changelog: changelog('1.1.0', '1.0.0'),
  checks: [{ status: 'completed', conclusion: 'success' }],
  tags: new Map([['swarupa-docs@1.0.0', 'c0ffee0']]),
  isPushed: false,
  contains: () => true,
};
const problemsOf = (change: Partial<SiteTag>) => findProblems({ ...correct, ...change });

test('a correct tag has no problem', () => {
  assert.deepEqual(problemsOf({}), []);
});

test('a tag needs the name of the site and a version with three numbers', () => {
  for (const tag of ['swarupa@1.1.0', 'swarupa-docs@1.1', 'swarupa-docs@1.1.0-beta.1', 'v1.1.0'])
    assert.deepEqual(problemsOf({ tag }), [`"${tag}" is not a tag such as swarupa-docs@1.0.0`]);
});

test('the package file and the newest entry of the changelog have the version of the tag', () => {
  assert.deepEqual(problemsOf({ version: '1.0.0' }), [
    'apps/docs/package.json has the version 1.0.0, not 1.1.0',
  ]);
  assert.deepEqual(problemsOf({ changelog: changelog('1.0.0') }), [
    'The newest entry of apps/docs/CHANGELOG.md is 1.0.0, not 1.1.0',
  ]);
  assert.deepEqual(problemsOf({ changelog: changelog() }), [
    'The newest entry of apps/docs/CHANGELOG.md is missing, not 1.1.0',
  ]);
});

test('the checks of the commit on `main` must be complete and green', () => {
  assert.deepEqual(problemsOf({ checks: [] }), [
    `The workflow Check has no run for c0ffee1 on main`,
  ]);
  assert.deepEqual(problemsOf({ checks: [{ status: 'in_progress', conclusion: null }] }), [
    'The workflow Check for c0ffee1 is not complete. Run this again when it is green',
  ]);
  for (const conclusion of ['failure', 'cancelled'])
    assert.deepEqual(problemsOf({ checks: [{ status: 'completed', conclusion }] }), [
      `The workflow Check for c0ffee1 has the result "${conclusion}"`,
    ]);
});

test('a tag with a higher version stops an older one', () => {
  const tags = new Map([
    ['swarupa-docs@1.0.0', 'c0ffee0'],
    ['swarupa-docs@1.10.0', 'c0ffee2'],
  ]);
  // As text, 1.10.0 comes before 1.9.0.
  assert.deepEqual(
    problemsOf({
      tag: 'swarupa-docs@1.9.0',
      version: '1.9.0',
      changelog: changelog('1.9.0'),
      tags,
    }),
    ['The site has a newer tag: swarupa-docs@1.10.0'],
  );
});

test('the commit must contain the commit of the tag before it', () => {
  const tags = new Map([
    ['swarupa-docs@1.0.10', 'c0ffee0'],
    ['swarupa-docs@1.0.9', 'c0ffee9'],
  ]);
  const contains = (other: string) => other !== 'c0ffee0';
  assert.deepEqual(problemsOf({ tags, contains }), [
    'c0ffee1 does not contain swarupa-docs@1.0.10, the tag before it',
  ]);
});

test('the first tag of the site has no tag before it', () => {
  assert.deepEqual(problemsOf({ tags: new Map(), contains: () => false }), []);
});

test('a tag that is on GitHub already must have the same commit', () => {
  assert.deepEqual(problemsOf({ tags: new Map([['swarupa-docs@1.1.0', commit]]) }), []);
  assert.deepEqual(problemsOf({ tags: new Map([['swarupa-docs@1.1.0', 'c0ffee2']]) }), [
    'On GitHub, swarupa-docs@1.1.0 is the commit c0ffee2, not c0ffee1',
  ]);
});

test('a pushed tag must still be on GitHub', () => {
  assert.deepEqual(problemsOf({ isPushed: true }), ['GitHub does not have swarupa-docs@1.1.0']);
  const tags = new Map([['swarupa-docs@1.1.0', commit]]);
  assert.deepEqual(problemsOf({ isPushed: true, tags }), []);
});

test('a tag of the site without a correct version does not count', () => {
  const tags = new Map([['swarupa-docs@2', 'c0ffee2']]);
  assert.deepEqual(problemsOf({ tags, contains: () => false }), []);
});
