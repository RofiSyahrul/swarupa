import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FUNCTIONS, linkFunctions } from './landing-page.ts';

test('a function has a link only if it has a page', () => {
  const groups = [{ names: ['on()', 'delegate()'], text: 'Listen to events' }];
  const pages = [{ title: 'on()', path: '/api/setup/on' }];
  assert.deepEqual(linkFunctions(groups, pages), [
    {
      functions: [
        { name: 'on()', path: '/api/setup/on' },
        { name: 'delegate()', path: undefined },
      ],
      text: 'Listen to events',
    },
  ]);
});

test('the functions of the setup context link to the guide that explains them', () => {
  const pages = [{ title: 'define()', path: '/api/setup/define' }];
  const links = linkFunctions(FUNCTIONS, pages).flatMap(({ functions }) => functions);
  for (const name of ['get()', 'query()', 'queryAll()']) {
    assert.equal(links.find((link) => link.name === name)?.path, '/guide/elements');
  }
});
