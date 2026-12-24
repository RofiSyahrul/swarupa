/** This file does not load happy-dom, which removes a capture listener also without its options. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { on } from './events.ts';

test('on removes a capture listener', () => {
  let calls = 0;
  const target = new EventTarget();
  const off = on(target, 'save', () => calls++, { capture: true });
  target.dispatchEvent(new Event('save'));
  assert.equal(calls, 1);

  off();
  target.dispatchEvent(new Event('save'));
  assert.equal(calls, 1);
});
