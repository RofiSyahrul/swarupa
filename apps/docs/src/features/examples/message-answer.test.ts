import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMessage } from './message-answer.ts';

const formOf = (fields: Record<string, string | Blob>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

test('a message needs an email address and a text', () => {
  assert.equal(isMessage(formOf({ email: 'luffy@example.com', message: 'Hello' })), true);
  assert.equal(isMessage(formOf({ email: 'luffy', message: 'Hello' })), false);
  assert.equal(isMessage(formOf({ email: 'luffy@example.com', message: ' \n ' })), false);
  assert.equal(isMessage(formOf({ email: 'luffy@example.com' })), false);
  assert.equal(isMessage(formOf({ email: 'luffy@example.com', message: new Blob(['a']) })), false);
});
