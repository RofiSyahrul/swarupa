import assert from 'node:assert/strict';
import { test } from 'node:test';
import { within } from '@testing-library/dom';
import { delegate, on } from './events.ts';
import { createScope } from './scope.ts';
import { page, setupUser } from './testing/dom.ts';

test('on listens until its scope goes away', async () => {
  const user = setupUser();
  page('<button type="button">Save</button>');
  const button = within(document.body).getByRole('button', { name: 'Save' });
  const targets: (EventTarget | null)[] = [];
  const scope = createScope();
  scope.run(() => {
    on(document, 'click', (event) => targets.push(event.target));
  });

  await user.click(button);
  assert.equal(targets.length, 1);
  assert.ok(targets[0] === button);

  scope.dispose();
  await user.click(button);
  assert.equal(targets.length, 1, 'the listener is gone');
});

test('delegate gives the nearest match inside its root', async () => {
  const user = setupUser();
  page(`
    <div data-item="outside">
      <section aria-label="Items">
        <button type="button" data-item="inside"><b>Save</b></button>
        <p>No item</p>
      </section>
    </div>`);
  const { getByRole, getByText } = within(document.body);
  const items: (string | undefined)[] = [];
  const scope = createScope();
  scope.run(() => {
    delegate(getByRole('region', { name: 'Items' }), 'click', '[data-item]', (_event, match) => {
      items.push(match.dataset.item);
    });
  });

  await user.click(getByText('Save'));
  assert.deepEqual(items, ['inside'], 'a click on a child of the button counts');
  await user.click(getByText('No item'));
  assert.deepEqual(items, ['inside'], 'a match outside the root does not count');

  scope.dispose();
  await user.click(getByText('Save'));
  assert.deepEqual(items, ['inside'], 'the listener is gone');
});

test('delegate works without a scope, and the function that it returns removes the listener', async () => {
  const user = setupUser();
  page('<div><button type="button">Save</button></div>');
  const button = within(document.body).getByRole('button', { name: 'Save' });
  let calls = 0;
  const off = delegate(document, 'click', 'button', () => calls++);
  await user.click(button);
  off();
  await user.click(button);
  assert.equal(calls, 1);
});

test('two scopes can listen with the same handler', () => {
  const target = page('<p></p>');
  let calls = 0;
  const handler = () => {
    calls += 1;
  };
  const [first, second] = [createScope(), createScope()];
  first.run(() => on(target, 'save', handler));
  second.run(() => on(target, 'save', handler));
  first.dispose();
  target.dispatchEvent(new Event('save'));
  assert.equal(calls, 1);
});

test('on listens to a list of events, and its function removes all the listeners', () => {
  const target = page('<p></p>');
  const seen: string[] = [];
  const off = on(target, ['save', 'send'], ({ type }) => seen.push(type));
  target.dispatchEvent(new Event('save'));
  target.dispatchEvent(new Event('send'));
  assert.deepEqual(seen, ['save', 'send']);
  off();
  target.dispatchEvent(new Event('save'));
  target.dispatchEvent(new Event('send'));
  assert.deepEqual(seen, ['save', 'send']);
});

test('on removes all its listeners, also when the caller changes the list of events later', () => {
  const target = page('<p></p>');
  const types = ['save', 'send'];
  let calls = 0;
  const off = on(target, types, () => calls++);
  types.pop();
  off();
  target.dispatchEvent(new Event('send'));
  assert.equal(calls, 0);
});

test('delegate listens to a list of events', () => {
  const root = page('<section><button type="button">Save</button></section>');
  const button = within(root).getByRole('button', { name: 'Save' });
  const seen: string[] = [];
  const off = delegate(root, ['save', 'send'], 'button', ({ type }) => seen.push(type));
  button.dispatchEvent(new Event('save', { bubbles: true }));
  button.dispatchEvent(new Event('send', { bubbles: true }));
  off();
  button.dispatchEvent(new Event('send', { bubbles: true }));
  assert.deepEqual(seen, ['save', 'send']);
});

test('with capture, delegate gets an event that does not bubble', () => {
  const root = page('<section><button type="button">Save</button></section>');
  const button = within(root).getByRole('button', { name: 'Save' });
  const seen: string[] = [];
  const add = (text: string) => () => seen.push(text);
  delegate(root, 'toggle', 'button', add('without'));
  const off = delegate(root, 'toggle', 'button', add('with'), { capture: true });
  button.dispatchEvent(new Event('toggle'));
  assert.deepEqual(seen, ['with']);
  off();
  button.dispatchEvent(new Event('toggle'));
  assert.deepEqual(seen, ['with']);
});
