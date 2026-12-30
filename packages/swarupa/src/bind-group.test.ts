import assert from 'node:assert/strict';
import { test } from 'node:test';
import { within } from '@testing-library/dom';
import { bindGroup } from './bind-group.ts';
import { define } from './define.ts';
import { flush } from './flush.ts';
import { effect, signal } from './signals.ts';
import { page, setupUser } from './testing/dom.ts';

const SIZES = `<fieldset>
  <label><input type="radio" name="size" value="s"> Small</label>
  <label><input type="radio" name="size" value="m" checked> Medium</label>
  <label><input type="checkbox" name="gift" value="yes" checked> Gift</label>
  <label>Note <input name="note" value="s"></label>
</fieldset>`;

/** The texts of the selected inputs and options. */
const selected = (group: HTMLElement) =>
  [...group.querySelectorAll<HTMLInputElement & HTMLOptionElement>('input, option')]
    .filter((item) => item.checked || item.selected)
    .map((item) => (item.closest('label') ?? item).textContent?.trim());

test('a text connects the radio buttons, and leaves the other inputs alone', async () => {
  const group = page(SIZES) as HTMLFieldSetElement;
  const size = signal('s');
  bindGroup(group, size);
  assert.deepEqual(selected(group), ['Small', 'Gift'], 'the signal wins at the start');
  assert.equal(size.value, 's');

  await setupUser().click(within(group).getByRole('radio', { name: 'Medium' }));
  assert.equal(size.value, 'm');
  size.value = 's';
  flush();
  assert.deepEqual(selected(group), ['Small', 'Gift']);

  size.value = '';
  flush();
  assert.deepEqual(selected(group), ['Gift'], 'an empty text selects no radio button');
  await setupUser().click(within(group).getByRole('checkbox', { name: 'Gift' }));
  assert.equal(size.value, '', 'no selected radio button gives an empty text');
});

const EXTRAS = `<fieldset>
  <label><input type="checkbox" name="extra" value="card" checked> Card</label>
  <label><input type="checkbox" name="extra" value="paper"> Paper</label>
  <label><input type="checkbox" name="extra" value="card,paper"> Both</label>
  <label><input type="radio" name="color" value="paper" checked> Red</label>
</fieldset>`;

test('an array connects the checkboxes, and leaves the radio buttons alone', async () => {
  const user = setupUser();
  const group = page(EXTRAS) as HTMLFieldSetElement;
  const box = (name: string) => within(group).getByRole('checkbox', { name });
  const extras = signal(['paper']);
  bindGroup(group, extras);
  assert.deepEqual(selected(group), ['Paper', 'Red'], 'the signal wins at the start');

  await user.click(box('Both'));
  await user.click(box('Card'));
  assert.deepEqual(extras.value, ['card', 'paper', 'card,paper'], 'the order of the page');
  for (const name of ['Card', 'Paper', 'Both']) await user.click(box(name));
  assert.deepEqual(extras.value, []);

  extras.value = ['card,paper'];
  flush();
  assert.deepEqual(selected(group), ['Both', 'Red']);
});

test('an array connects a select with more than one option', async () => {
  const select = page(`<select multiple>
    <option value="s" selected>Small</option><option>Medium</option><option>Large</option>
  </select>`) as HTMLSelectElement;
  const sizes = signal(['Medium']);
  bindGroup(select, sizes);
  assert.deepEqual(selected(select), ['Medium']);
  await setupUser().selectOptions(select, 'Small');
  assert.deepEqual(sizes.value, ['s', 'Medium']);
  sizes.value = ['Large'];
  flush();
  assert.deepEqual(selected(select), ['Large']);
});

test('a refused choice goes back to the value of the signal', async () => {
  const form = page(`<form>${SIZES}${EXTRAS}</form>`);
  const [sizes, extras] = form.querySelectorAll('fieldset');
  assert.ok(sizes && extras);
  bindGroup(sizes, {
    get value() {
      return 'm';
    },
    set value(_next: string) {},
  });
  const one = ['paper'];
  bindGroup(extras, {
    get value() {
      return one;
    },
    set value(_next: string[]) {},
  });
  await setupUser().click(within(sizes).getByRole('radio', { name: 'Small' }));
  await setupUser().click(within(extras).getByRole('checkbox', { name: 'Card' }));
  assert.deepEqual(selected(sizes), ['Medium', 'Gift']);
  assert.deepEqual(selected(extras), ['Paper', 'Red']);
});

test('bindGroup gives a function that stops both directions', async () => {
  const group = page(SIZES) as HTMLFieldSetElement;
  const size = signal('s');
  const stop = bindGroup(group, size);
  stop();
  await setupUser().click(within(group).getByRole('radio', { name: 'Medium' }));
  assert.equal(size.value, 's');
  size.value = '';
  flush();
  assert.deepEqual(selected(group), ['Medium', 'Gift']);
});

test('bindGroup stops with its scope', () => {
  const extras = signal(['card']);
  define('leaving-group', ({ get }) => {
    bindGroup(get('fieldset'), extras);
  });
  const host = page(`<leaving-group>${EXTRAS}</leaving-group>`);
  flush();
  host.remove();
  flush();
  extras.value = ['paper'];
  flush();
  assert.deepEqual(selected(host), ['Card', 'Red']);
});

test('an effect that calls bindGroup does not follow its signal', () => {
  const group = page(SIZES) as HTMLFieldSetElement;
  const size = signal('s');
  let runs = 0;
  const stop = effect(() => {
    runs++;
    bindGroup(group, size);
  });
  size.value = 'm';
  flush();
  assert.equal(runs, 1);
  assert.deepEqual(selected(group), ['Medium', 'Gift']);
  stop();
});

test('the other inputs in the fieldset do not change the signal', async () => {
  const user = setupUser();
  const group = page(`<fieldset>
    <label>Filter <input></label>
    <label><input type="checkbox" value="a"> A</label>
    <label><input type="checkbox" value="b"> B</label>
    <label>Sort <select><option>a</option><option>b</option></select></label>
  </fieldset>`) as HTMLFieldSetElement;
  const { getByRole } = within(group);
  const first = ['a', 'late'];
  const letters = signal(first);
  bindGroup(group, letters);
  await user.type(getByRole('textbox'), 'x');
  await user.selectOptions(getByRole('combobox'), 'b');
  assert.ok(letters.value === first, 'a value without a checkbox stays, and no effect runs');

  await user.click(getByRole('checkbox', { name: 'B' }));
  assert.deepEqual(letters.value, ['a', 'b']);
  await user.click(getByRole('checkbox', { name: 'A' }));
  assert.deepEqual(letters.value, ['b'], 'an option with the same value does not count');
});
