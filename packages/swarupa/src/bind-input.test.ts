import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { within } from '@testing-library/dom';
import { bindInput } from './bind-input.ts';
import { define } from './define.ts';
import { exposeProp } from './expose-prop.ts';
import { flush } from './flush.ts';
import { effect, signal } from './signals.ts';
import { page, setupUser } from './testing/dom.ts';

const inputOf = (html: string) => page(html) as HTMLInputElement;

test('the signal wins at the start', () => {
  const input = inputOf('<input value="Ada">');
  const name = signal('Grace');
  bindInput(input, 'value', name);
  assert.equal(input.value, 'Grace');
  assert.equal(name.value, 'Grace');
});

test('the text of the user goes into the signal, and a change of the signal into the input', async () => {
  const input = inputOf('<input value="Ada">');
  const name = signal(input.value);
  bindInput(input, 'value', name);
  await setupUser().type(within(document.body).getByRole('textbox'), ' L');
  assert.equal(name.value, 'Ada L');
  name.value = '';
  flush();
  assert.equal(input.value, '');
});

test('bindInput connects a textarea, a select, a number and a checkbox', async () => {
  const user = setupUser();
  const form = page(`<form>
    <textarea></textarea>
    <select><option>s</option><option>m</option></select>
    <input type="number">
    <input type="checkbox">
  </form>`);
  const { getByRole } = within(form);
  const note = signal('One');
  const size = signal('m');
  const count = signal(5);
  const done = signal(true);
  const textarea = getByRole<HTMLTextAreaElement>('textbox');
  const select = getByRole<HTMLSelectElement>('combobox');
  const number = getByRole<HTMLInputElement>('spinbutton');
  const checkbox = getByRole<HTMLInputElement>('checkbox');
  bindInput(textarea, 'value', note);
  bindInput(select, 'value', size);
  bindInput(number, 'valueAsNumber', count);
  bindInput(checkbox, 'checked', done);
  const onPage = () => [textarea.value, select.value, number.value, checkbox.checked];
  const inSignals = () => [note.value, size.value, count.value, done.value];
  assert.deepEqual(onPage(), ['One', 'm', '5', true]);

  await user.type(textarea, ' two');
  await user.selectOptions(select, 's');
  await user.type(number, '0');
  await user.click(checkbox);
  assert.deepEqual(inSignals(), ['One two', 's', 50, false]);

  await user.clear(number);
  assert.ok(Number.isNaN(count.value), 'an empty number input gives NaN');
  count.value = 7;
  flush();
  assert.equal(number.value, '7');
  count.value = Number.NaN;
  flush();
  assert.equal(number.value, '');
});

test('two inputs can share one signal', async () => {
  const form = page('<form><input aria-label="First"><input aria-label="Second"></form>');
  const first = within(form).getByRole<HTMLInputElement>('textbox', { name: 'First' });
  const second = within(form).getByRole<HTMLInputElement>('textbox', { name: 'Second' });
  const name = signal('');
  bindInput(first, 'value', name);
  bindInput(second, 'value', name);
  await setupUser().type(first, 'Ada');
  assert.equal(second.value, 'Ada');
  await setupUser().type(second, ' L');
  assert.equal(first.value, 'Ada L');
});

interface NameField extends HTMLElement {
  name: string;
}
declare global {
  interface HTMLElementTagNameMap {
    'name-field': NameField;
  }
}

test('bindInput accepts a signal of exposeProp()', async () => {
  define('name-field', ({ host, get }) => {
    bindInput(get('input'), 'value', exposeProp(host, 'name', 'Ada'));
  });
  const host = page('<name-field><input></name-field>') as NameField;
  flush();
  const input = within(host).getByRole<HTMLInputElement>('textbox');
  await setupUser().type(input, ' L');
  assert.equal(host.name, 'Ada L');
  host.name = 'Grace';
  flush();
  assert.equal(input.value, 'Grace');
});

test('the input shows the value of a setter when the user leaves it, not while the user types', async () => {
  const user = setupUser();
  const input = inputOf('<input>');
  const saved = signal('');
  const upper = {
    get value() {
      return saved.value;
    },
    set value(next) {
      saved.value = next.trim().toUpperCase();
    },
  };
  bindInput(input, 'value', upper);
  await user.type(input, 'ada ');
  assert.equal(input.value, 'ada ');
  assert.equal(saved.value, 'ADA');
  await user.tab();
  assert.equal(input.value, 'ADA');

  saved.value = 'GRACE';
  flush();
  assert.equal(input.value, 'GRACE', 'a change by code comes at once');
});

test('a checkbox shows a refused choice immediately', async () => {
  const checkbox = inputOf('<input type="checkbox">');
  const never = {
    get value() {
      return false;
    },
    set value(_next: boolean) {},
  };
  bindInput(checkbox, 'checked', never);
  await setupUser().click(checkbox);
  assert.equal(checkbox.checked, false);
});

test('bindInput gives a function that stops both directions', async () => {
  const input = inputOf('<input>');
  const name = signal('Ada');
  const stop = bindInput(input, 'value', name);
  stop();
  await setupUser().type(input, ' L');
  assert.equal(name.value, 'Ada');
  name.value = 'Grace';
  flush();
  assert.equal(input.value, 'Ada L');
});

test('bindInput stops with its scope', async () => {
  const name = signal('Ada');
  define('leaving-field', ({ get }) => {
    bindInput(get('input'), 'value', name);
  });
  const host = page('<leaving-field><input></leaving-field>');
  flush();
  const input = within(host).getByRole<HTMLInputElement>('textbox');
  host.remove();
  flush();
  name.value = 'Grace';
  flush();
  assert.equal(input.value, 'Ada');
  // Not with user-event, because the input is not on the page.
  input.value = 'Ada L';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(name.value, 'Grace');
});

test('the input shows the signal when an earlier effect changes the signal back', async () => {
  const input = inputOf('<input>');
  const name = signal('Ada');
  const stop = effect(() => {
    name.value = name.value.slice(0, 3);
  });
  bindInput(input, 'value', name);
  await setupUser().type(input, 'm');
  assert.equal(name.value, 'Ada');
  assert.equal(input.value, 'Ada');
  stop();
});

test('an effect that clicks a checkbox does not follow its signal', () => {
  const checkbox = inputOf('<input type="checkbox">');
  const done = signal(false);
  bindInput(checkbox, 'checked', done);
  let runs = 0;
  const stop = effect(() => {
    runs++;
    checkbox.click();
  });
  assert.equal(done.value, true);
  done.value = false;
  flush();
  assert.equal(runs, 1);
  assert.equal(checkbox.checked, false);
  stop();
});

test('a direct write to the input does not change the signal', () => {
  const input = inputOf('<input>');
  const name = signal('Ada');
  bindInput(input, 'value', name);
  input.value = 'Grace';
  flush();
  assert.equal(name.value, 'Ada');
});

test('the function that stops bindInput does not keep the input in memory', async () => {
  setFlagsFromString('--expose-gc');
  const collectGarbage: () => void = runInNewContext('gc');
  function startAndStop() {
    const input = document.createElement('input');
    const stop = bindInput(input, 'value', signal('a'));
    stop();
    return { stop, reference: new WeakRef(input) };
  }
  const { stop, reference } = startAndStop();
  await new Promise((resolve) => setTimeout(resolve));
  collectGarbage();

  assert.ok(reference.deref() === undefined);
  stop();
});
