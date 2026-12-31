import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findNewest, type Release } from './rules.ts';

const release = (tagName: string, change: Partial<Release> = {}): Release => ({
  tagName,
  isLatest: false,
  isDraft: false,
  isPrerelease: false,
  ...change,
});
const newestOf = (...releases: Release[]) => findNewest(releases)?.tagName;

test('a helper package does not count, also with a higher version', () => {
  assert.equal(
    newestOf(
      release('swarupa-testing@0.3.0', { isLatest: true }),
      release('swarupa-lint@0.2.0'),
      release('swarupa@0.2.0'),
    ),
    'swarupa@0.2.0',
  );
});

test('the highest version is the newest, in each order of the releases', () => {
  // As text, 0.10.0 comes before 0.9.0.
  const releases = ['swarupa@0.9.0', 'swarupa@0.10.0', 'swarupa@0.9.1'].map((tag) => release(tag));
  assert.equal(newestOf(...releases), 'swarupa@0.10.0');
  assert.equal(newestOf(...releases.reverse()), 'swarupa@0.10.0');
});

test('a draft and a prerelease do not count', () => {
  assert.equal(
    newestOf(
      release('swarupa@0.4.0', { isDraft: true }),
      release('swarupa@0.3.1', { isPrerelease: true }),
      release('swarupa@0.3.0-beta.1'),
      release('swarupa@0.2.0'),
    ),
    'swarupa@0.2.0',
  );
});

test('without a release of swarupa, there is no newest one', () => {
  assert.equal(newestOf(release('swarupa-lint@0.2.0')), undefined);
});
