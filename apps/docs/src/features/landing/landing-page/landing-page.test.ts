import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linkFunctions } from './landing-page.ts';

test('a function has a link only if it has a page', () => {
  const groups = [{ names: ['on()', 'delegate()'], text: 'Listen to events' }];
  const pages = [{ title: 'on()', path: '/api/components/on' }];
  assert.deepEqual(linkFunctions(groups, pages), [
    {
      functions: [
        { name: 'on()', path: '/api/components/on' },
        { name: 'delegate()', path: undefined },
      ],
      text: 'Listen to events',
    },
  ]);
});
