import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareVersions } from './compare-versions.ts';

test('each part of a version is a number, and not text', () => {
  const versions = ['0.10.0', '1.0.0', '0.9.10', '0.9.9'];
  assert.deepEqual(versions.sort(compareVersions), ['0.9.9', '0.9.10', '0.10.0', '1.0.0']);
});

test('two tags of one package compare by their versions', () => {
  const tags = ['swarupa@0.10.0', 'swarupa@0.9.0'];
  assert.deepEqual(tags.sort(compareVersions), ['swarupa@0.9.0', 'swarupa@0.10.0']);
});
