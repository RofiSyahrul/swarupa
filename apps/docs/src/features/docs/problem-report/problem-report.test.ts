import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const root = join(import.meta.dirname, '../../../../../..');

test('each field of the form is a field of the issue form on GitHub', () => {
  const markup = readFileSync(join(import.meta.dirname, 'problem-report.astro'), 'utf8');
  const template = /name="template" value="([^"]+)"/.exec(markup)?.[1] ?? '';
  const issueForm = readFileSync(join(root, '.github/ISSUE_TEMPLATE', template), 'utf8');
  const names = [...markup.matchAll(/ name="([^"]+)"/g)].map(([, name]) => name);
  const ids = [...issueForm.matchAll(/^ {4}id: (.+)$/gm)].map(([, id]) => id);
  assert.deepEqual(names, ['template', ...ids]);
  assert.equal(ids.length, 3);
});
