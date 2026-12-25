import assert from 'node:assert/strict';
import { test } from 'node:test';
import { neighborsOf } from './doc-page.ts';

const pages = ['/start/a', '/guide/b', '/api/components/c'].map((path) => ({ path }));

test('the next and the previous page are in the same section', () => {
  assert.deepEqual(neighborsOf(pages, '/start/a'), {
    previous: undefined,
    next: { path: '/guide/b' },
  });
  assert.deepEqual(neighborsOf(pages, '/guide/b'), {
    previous: { path: '/start/a' },
    next: undefined,
  });
});
