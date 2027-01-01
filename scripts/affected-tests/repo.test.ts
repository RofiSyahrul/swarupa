import assert from 'node:assert/strict';
import { matchesGlob } from 'node:path';
import { test } from 'node:test';
import { listFiles, readRepo } from './repo.ts';
import { RULES, selectTests, WITHOUT_EFFECT } from './rules.ts';

const files = listFiles();
const repo = readRepo();

test('each path in the rules is in the repo', () => {
  const paths = [...WITHOUT_EFFECT, ...RULES.flatMap((rule) => rule.files)];
  // The folder has no file after a release.
  const missing = paths.filter(
    (path) => path !== '.changeset/**' && !files.some((file) => matchesGlob(file, path)),
  );
  assert.deepEqual(missing, []);
});

test('each test that a rule selects is in the repo', () => {
  const missing = RULES.flatMap((rule) =>
    files
      .filter((file) => rule.files.some((path) => matchesGlob(file, path)))
      .flatMap((file) => rule.select(file, repo))
      .filter((target) => !files.some((file) => file.startsWith(target.file)))
      .map((target) => target.file),
  );
  assert.deepEqual([...new Set(missing)], []);
});

test('the rules know each file that the site or the library uses', () => {
  assert.deepEqual(selectTests(files, repo, []).unknown, []);
});
