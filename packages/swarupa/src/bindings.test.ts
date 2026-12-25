import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { attr, style, text, toggleClass } from './bindings.ts';
import { flush } from './flush.ts';
import { signal } from './signals.ts';
import { page } from './testing/dom.ts';

test('text keeps the text equal to the result', () => {
  const element = page('<p>70</p>');
  const days = signal(70);
  text(element, () => days.value);
  days.value = 67;
  flush();
  assert.equal(element.textContent, '67');
});

test('text throws an error when the element has child elements, and keeps them', () => {
  const element = page('<p class="label"><b>Drill</b> <i>1/3</i></p>');
  assert.throws(() => text(element, () => 'Mock'), {
    message: /<p class="label">.*has child elements/,
  });
  assert.equal(element.children.length, 2);
});

test('attr sets, empties and removes an attribute', () => {
  const element = page('<p title="old"></p>');
  const value = signal<string | number | boolean | null>('new');
  attr(element, 'title', () => value.value);
  const results = [element.getAttribute('title')];
  for (const next of [5, true, false, 'again', null]) {
    value.value = next;
    flush();
    results.push(element.getAttribute('title'));
  }
  assert.deepEqual(results, ['new', '5', '', null, 'again', null]);
});

test('toggleClass adds and removes one class', () => {
  const element = page('<p class="card"></p>');
  const done = signal(true);
  toggleClass(element, 'done', () => done.value);
  assert.equal(element.className, 'card done');
  done.value = false;
  flush();
  assert.equal(element.className, 'card');
});

// Not toggleClass(): happy-dom writes the class also when it does not change. A browser does not.
test('text and attr do not write to the page when the result is the same', () => {
  const element = page('<p title="7 days">7 days</p>');
  const today = signal(1);
  const observer = new MutationObserver(() => {});
  observer.observe(element, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  const withToday = <T>(value: T) => (today.value > 0 ? value : value);
  text(element, () => withToday('7 days'));
  attr(element, 'title', () => withToday('7 days'));
  attr(element, 'hidden', () => withToday(false));
  today.value = 2;
  flush();
  assert.equal(observer.takeRecords().length, 0);

  text(element, () => 'changed');
  assert.notEqual(observer.takeRecords().length, 0, 'the observer sees a real change');
});

test('a binding gives a function that stops it', () => {
  const element = page('<p></p>');
  const count = signal(1);
  const stop = text(element, () => count.value);
  stop();
  count.value = 2;
  flush();
  assert.equal(element.textContent, '1');
});

test('style keeps a style equal to the result, and does not write the same value again', () => {
  const element = page('<p style="--part: 0.5"></p>');
  const today = signal(1);
  const part = signal(0.5);
  const write = mock.method(element.style, 'setProperty');
  style(element, '--part', () => (today.value ? part.value : 0));
  today.value = 2;
  flush();
  assert.equal(write.mock.callCount(), 0);
  part.value = 0.75;
  flush();
  assert.equal(element.style.getPropertyValue('--part'), '0.75');
});

test('style keeps a style of an SVG element equal to the result', () => {
  const element: Element = page('<svg></svg>');
  const part = signal(0.5);
  assert.ok(element instanceof SVGElement);
  style(element, 'opacity', () => part.value);
  part.value = 0.75;
  flush();
  assert.equal(element.style.getPropertyValue('opacity'), '0.75');
});
