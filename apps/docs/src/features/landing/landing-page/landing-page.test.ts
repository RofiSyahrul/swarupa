import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linkFunctions } from './landing-page.ts';

const pages = [{ title: 'on()', path: '/api/setup/on' }];

test('a function links to its API page, or to the page of its group', () => {
  const groups = [{ names: ['on()', 'get()'], text: 'Use the page', path: '/guide/elements' }];
  assert.deepEqual(linkFunctions(groups, pages), [
    {
      functions: [
        { name: 'on()', path: '/api/setup/on' },
        { name: 'get()', path: '/guide/elements' },
      ],
      text: 'Use the page',
    },
  ]);
});

test('a function without a page is an error', () => {
  const groups = [{ names: ['delegate()'], text: 'Listen to events' }];
  assert.throws(() => linkFunctions(groups, pages), /delegate\(\) .* has no page/);
});
