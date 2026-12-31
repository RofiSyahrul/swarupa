/** Only this file has `attachInternals()`. The other tests show that a normal component works without it. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { getByRole } from '@testing-library/dom';
import { define, effect, exposeProp, flush, onCleanup } from './index.ts';
import { page, setupUser, throwReportedErrors } from './testing/dom.ts';

throwReportedErrors();
// Not with `import`, because the types of the package replace the types of the DOM in all files.
const require = createRequire(import.meta.url);
require('element-internals-polyfill');

interface RatingField extends HTMLElement {
  value: string;
}
declare global {
  interface HTMLElementTagNameMap {
    'rating-field': RatingField;
  }
}

const seen: ElementInternals[] = [];

define(
  'rating-field',
  ({ host, internals }) => {
    seen.push(internals);
    const value = exposeProp(host, 'value', '');
    effect(() => {
      internals.setFormValue(value.value);
      internals.setValidity({ valueMissing: !value.value }, value.value ? '' : 'Select a rating');
    });
  },
  { formAssociated: true },
);

/** Put a form with `fields` on the page, and return the form and its fields. */
function open(fields: string) {
  seen.length = 0;
  const form = page(`<form>${fields}<button>Send</button></form>`) as HTMLFormElement;
  flush();
  return { form, fields: [...form.querySelectorAll('rating-field')] };
}

test('the form sends the value of a form field, and refuses an incorrect one', async () => {
  const user = setupUser();
  const { form, fields } = open('<rating-field name="food"></rating-field>');
  const sent: unknown[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sent.push([...new FormData(form)]);
  });
  // Not with form.checkValidity(), because happy-dom does not ask a component there.
  const send = () => user.click(getByRole(form, 'button', { name: 'Send' }));
  await send();
  assert.deepEqual(sent, []);
  assert.equal(seen[0]?.validationMessage, 'Select a rating');

  const [food] = fields;
  assert.ok(food);
  food.value = '4';
  flush();
  await send();
  assert.deepEqual(sent, [[['food', '4']]]);
});

test('each form field has its own internals', () => {
  const { form, fields } = open(
    '<rating-field name="food"></rating-field><rating-field name="room"></rating-field>',
  );
  for (const [index, field] of fields.entries()) field.value = String(index + 1);
  flush();
  assert.deepEqual(
    [...new FormData(form)],
    [
      ['food', '1'],
      ['room', '2'],
    ],
  );
  assert.ok(seen[0]?.form === form);
});

test('a form field that leaves the page and returns gets the same internals', () => {
  const { form, fields } = open('<rating-field name="food"></rating-field>');
  fields[0]?.remove();
  flush();
  form.append(...fields);
  flush();
  assert.equal(seen.length, 2);
  assert.ok(seen[0] === seen[1]);
});

test('an error in the setup of a form field is reported, and its cleanups run', () => {
  const calls: string[] = [];
  define(
    'broken-field',
    () => {
      onCleanup(() => calls.push('cleanup'));
      throw new Error('broken setup');
    },
    { formAssociated: true },
  );
  page('<broken-field></broken-field>');
  assert.throws(flush, /broken setup/);
  assert.deepEqual(calls, ['cleanup']);
});

test('only a component with the option is a form field, and has internals', () => {
  const contexts: object[] = [];
  define('plain-field', (context) => {
    contexts.push(context);
  });
  page('<plain-field></plain-field>');
  flush();
  const isFormField = (tag: string) =>
    (customElements.get(tag) as { formAssociated?: boolean } | undefined)?.formAssociated;
  assert.equal(isFormField('rating-field'), true);
  assert.equal(isFormField('plain-field'), undefined);
  assert.equal(contexts.length, 1);
  assert.equal('internals' in (contexts[0] ?? {}), false);
});
