import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentOf } from './site-menu.shared.ts';

test('the link to the open page is "page", and to its section "true"', () => {
  assert.equal(currentOf('/guide', '/guide'), 'page');
  assert.equal(currentOf('/guide', '/guide/events'), 'true');
  assert.equal(currentOf('/guide', '/start/getting-started'), 'true');
  assert.equal(currentOf('/api', '/api/setup/define'), 'true');
});

test('a link to another section, or on a page without a section, is not current', () => {
  assert.equal(currentOf('/guide', '/api/setup/define'), undefined);
  assert.equal(currentOf('/guide', '/'), undefined);
});
