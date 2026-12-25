import './node.ts';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { bindText, define, effect, onCleanup, signal } from 'swarupa';
import { cleanup, mount } from './index.ts';

afterEach(cleanup);

test('mount puts the element on the page, and its components are ready', () => {
  define('ready-card', ({ get }) => {
    bindText(get('output'), () => 'ready');
  });
  const card = mount('<ready-card><output></output></ready-card>');
  assert.ok(card.parentElement === document.body);
  assert.equal(card.localName, 'ready-card');
  assert.equal(card.textContent, 'ready');
});

test('cleanup removes the element and stops its components', () => {
  const log: string[] = [];
  define('logged-card', () => {
    onCleanup(() => log.push('stopped'));
  });
  const card = mount('<div><logged-card></logged-card></div>');
  assert.deepEqual(log, []);
  cleanup();
  assert.equal(card.isConnected, false);
  assert.deepEqual(log, ['stopped']);
});

test('cleanup removes the elements of all calls, in the sequence of the page until then', () => {
  const first = mount('<p>first</p>');
  const second = mount('<p>second</p>');
  assert.ok(first.nextElementSibling === second);
  cleanup();
  assert.equal(document.querySelectorAll('p').length, 0);
});

test('cleanup keeps the elements that mount did not add', () => {
  const other = document.createElement('main');
  document.body.append(other);
  mount('<p></p>');
  cleanup();
  assert.ok(other.isConnected);
  other.remove();
});

test('cleanup works after the test removed the element, and when there is no element', () => {
  mount('<p></p>').remove();
  cleanup();
  cleanup();
  assert.equal(document.body.childElementCount, 0);
});

test('cleanup also runs the effects that wait', () => {
  const count = signal(1);
  const seen: number[] = [];
  const stop = effect(() => {
    seen.push(count.value);
  });
  count.value = 2;
  cleanup();
  stop();
  assert.deepEqual(seen, [1, 2]);
});

test('mount accepts space around the element, and an element that needs a special parent', () => {
  assert.equal(mount('\n  <p></p>\n').localName, 'p');
  assert.equal(mount('<tr><td>1</td></tr>').localName, 'tr');
});

test('mount rejects HTML that does not have exactly one element at the top', () => {
  const message = (count: number) => ({
    message: `mount() needs HTML with one element at the top, not ${count}`,
  });
  assert.throws(() => mount(''), message(0));
  assert.throws(() => mount('only text'), message(0));
  assert.throws(() => mount('<p></p><p></p>'), message(2));
  const text = { message: 'mount() found text next to the element: "Total:"' };
  assert.throws(() => mount('Total: <p></p>'), text);
  assert.equal(document.body.childElementCount, 0, 'the page did not change');
});
