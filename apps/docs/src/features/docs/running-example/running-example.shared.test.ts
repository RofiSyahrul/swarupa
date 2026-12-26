import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tabAfter } from './running-example.shared.ts';

test('the arrow keys, Home and End select a tab, and other keys do not', () => {
  assert.equal(tabAfter('ArrowRight', 0, 3), 1);
  assert.equal(tabAfter('ArrowRight', 2, 3), 0);
  assert.equal(tabAfter('ArrowLeft', 0, 3), 2);
  assert.equal(tabAfter('Home', 1, 3), 0);
  assert.equal(tabAfter('End', 1, 3), 2);
  assert.equal(tabAfter('Tab', 1, 3), undefined);
  assert.equal(tabAfter('toString', 1, 3), undefined);
});
