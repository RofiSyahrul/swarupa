import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isLikeTitle } from './title-transition.shared.ts';

test('a link is like a title if the title has each of its words, in any form', () => {
  assert.ok(isLikeTitle('Getting started', 'Getting started'));
  assert.ok(isLikeTitle('Get started', 'Getting started'));
  assert.ok(isLikeTitle('define()', 'define()'));
});

test('a link with other words, or without words, is not like a title', () => {
  assert.ok(!isLikeTitle('Guide', 'Getting started'));
  assert.ok(!isLikeTitle('API', 'define()'));
  assert.ok(!isLikeTitle('Back to the start page', 'Getting started'));
  assert.ok(!isLikeTitle('', 'define()'));
});
