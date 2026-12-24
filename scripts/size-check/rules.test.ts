import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSize } from './rules.ts';

test('the largest correct size is 5,119 bytes', () => {
  assert.deepEqual(checkSize(5119), {
    ok: true,
    message: 'swarupa has 5,119 bytes, minified, with gzip. It must have less than 5,120.',
  });
});

test('5,120 bytes is too large', () => {
  assert.equal(checkSize(5120).ok, false);
  assert.match(checkSize(5120).message, /has 5,120 bytes/);
});
