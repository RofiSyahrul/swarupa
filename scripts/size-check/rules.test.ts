import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSize, compareSizes } from './rules.ts';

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

test('the comparison shows both sizes and how much the library grew', () => {
  assert.equal(
    compareSizes({ base: 2991, current: 3042 }),
    [
      '| Code | Size, minified, with gzip |',
      '|---|---|',
      '| `main` before this change | 2,991 bytes |',
      '| This change | 3,042 bytes (+51) |',
    ].join('\n'),
  );
});

test('the comparison shows how much the library shrank', () => {
  assert.match(compareSizes({ base: 4200, current: 2991 }), /2,991 bytes \(-1,209\)/);
});

test('the comparison of equal sizes shows no sign', () => {
  assert.match(compareSizes({ base: 2991, current: 2991 }), /2,991 bytes \(0\)/);
});
