import assert from 'node:assert/strict';
import { test } from 'node:test';
import { define } from 'swarupa';
import { mount } from 'swarupa-testing';

test('a form has the value of a form field', () => {
  define('color-field', ({ internals }) => internals.setFormValue('red'), {
    formAssociated: true,
  });
  const form = mount('<form><color-field name="color"></color-field></form>');
  assert.deepEqual([...new FormData(form)], [['color', 'red']]);
});
