import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cases } from './cases.ts';

const CASE_ROW = /^\| \*\*(.+?)\*\* \|/gm;

test('the method describes each case', () => {
  const readme = readFileSync(join(import.meta.dirname, 'README.md'), 'utf8');
  const described = Array.from(readme.matchAll(CASE_ROW), ([, name]) => name);
  assert.deepEqual(described, Object.keys(cases));
});
