import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkBooking, readBooking } from 'swarupa-examples/booking-form/booking-form.shared.ts';
import { answerTo, WORKSHOPS } from './booking-answer.ts';

const OPTION = /<option value="(\w+)">([^<]+)</g;
const folder = join(import.meta.dirname, '../../../../../examples/booking-form');
const correct = { name: 'Luffy', email: 'luffy@example.com', workshop: 'bread', seats: '2' };

function formOf(values: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  return form;
}
const errorsOf = (values: Partial<typeof correct>) => checkBooking({ ...correct, ...values });

test('a correct booking has no error', () => {
  assert.deepEqual(checkBooking(correct), {});
});

test('each field has a rule', () => {
  assert.deepEqual(checkBooking({ name: '', email: '', workshop: '', seats: '' }), {
    name: 'Write your name.',
    email: 'Write an email address, such as luffy@example.com.',
    workshop: 'Select a workshop.',
    seats: 'Write a number from 1 to 4.',
  });
  for (const email of ['luffy', 'luffy@', '@example.com', 'a b@example.com']) {
    assert.deepEqual(Object.keys(errorsOf({ email })), ['email'], email);
  }
  for (const seats of ['0', '5', '1.5', 'two', '-1', '1e0']) {
    assert.deepEqual(Object.keys(errorsOf({ seats })), ['seats'], seats);
  }
});

test('the form gives texts without outer spaces, and at most 100 characters', () => {
  assert.deepEqual(readBooking(formOf({ ...correct, name: ' Luffy ' })), correct);
  assert.equal(readBooking(formOf({ name: 'a'.repeat(500) })).name.length, 100);
  assert.deepEqual(readBooking(new FormData()), { name: '', email: '', workshop: '', seats: '' });
});

test('a file in place of a text is an empty text', () => {
  const form = formOf(correct);
  form.set('name', new File(['a'], 'a.txt'));
  assert.equal(readBooking(form).name, '');
});

test('the server confirms a correct booking', () => {
  assert.deepEqual(answerTo(correct), {
    errors: {},
    message: 'Luffy, your booking for “Bread baking” with 2 seats is correct.',
  });
  assert.match(answerTo({ ...correct, seats: '1' }).message, /with 1 seat is/);
});

test('only the server knows which workshop is full, and which ones there are', () => {
  const full = { ...correct, workshop: 'basket' };
  assert.deepEqual(checkBooking(full), {});
  assert.deepEqual(answerTo(full), {
    errors: { workshop: 'This workshop is full. Select another one.' },
    message: '',
  });
  for (const workshop of ['pottery', 'toString']) {
    assert.deepEqual(answerTo({ ...correct, workshop }).errors, {
      workshop: 'Select a workshop.',
    });
  }
  const files = ['index.html', 'booking-form.ts', 'booking-form.shared.ts'];
  for (const file of files) {
    assert.doesNotMatch(readFileSync(join(folder, file), 'utf8'), /\bfull\b/i, file);
  }
});

test('the server also uses the rules of the browser', () => {
  assert.deepEqual(answerTo({ ...correct, name: '' }), {
    errors: { name: 'Write your name.' },
    message: '',
  });
});

test('the form has each workshop of the server', () => {
  const markup = readFileSync(join(folder, 'index.html'), 'utf8');
  const options = [...markup.matchAll(OPTION)].map(([, value, title]) => [value, title]);
  assert.deepEqual(
    options,
    [...WORKSHOPS].map(([value, { title }]) => [value, title]),
  );
});
