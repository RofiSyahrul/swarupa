import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentOf } from './site-menu.ts';

test('the link to the open page is "page", and to its section "true"', () => {
  assert.equal(currentOf('/start/getting-started', '/start/getting-started'), 'page');
  assert.equal(currentOf('/start/getting-started', '/guide/events'), 'true');
});

test('a link to another section, or on a page without a section, is not current', () => {
  assert.equal(currentOf('/start/getting-started', '/api/components/define'), undefined);
  assert.equal(currentOf('/start/getting-started', '/'), undefined);
});
