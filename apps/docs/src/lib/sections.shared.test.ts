import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sectionOf } from './sections.shared.ts';

test('the section of an address is an entry of the main menu', () => {
  assert.equal(sectionOf('/guide/events')?.name, 'Guide');
  assert.equal(sectionOf('/start/getting-started')?.name, 'Guide');
  assert.equal(sectionOf('/api/shared-values/share')?.name, 'API');
  assert.equal(sectionOf('/demos')?.name, 'Demos');
  assert.equal(sectionOf('/demos/table')?.name, 'Demos');
  assert.equal(sectionOf('/'), undefined);
  assert.equal(sectionOf('/apis/components/x'), undefined);
});
