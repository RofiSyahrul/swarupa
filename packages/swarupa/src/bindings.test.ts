import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { bindAttr, bindClass, bindStyle, bindText } from './bindings.ts';
import { flush } from './flush.ts';
import { signal } from './signals.ts';
import { page } from './testing/dom.ts';

test('bindText keeps the text equal to the result', () => {
  const element = page('<p>70</p>');
  const days = signal(70);
  bindText(element, () => days.value);
  days.value = 67;
  flush();
  assert.equal(element.textContent, '67');
});

test('bindText throws an error when the element has child elements, and keeps them', () => {
  const element = page('<p class="label"><b>Drill</b> <i>1/3</i></p>');
  assert.throws(() => bindText(element, () => 'Mock'), {
    message: /<p class="label">.*has child elements/,
  });
  assert.equal(element.children.length, 2);
});

test('bindAttr sets, empties and removes an attribute', () => {
  const element = page('<p title="old"></p>');
  const value = signal<string | number | boolean | null>('new');
  bindAttr(element, 'title', () => value.value);
  const results = [element.getAttribute('title')];
  for (const next of [5, true, false, 'again', null]) {
    value.value = next;
    flush();
    results.push(element.getAttribute('title'));
  }
  assert.deepEqual(results, ['new', '5', '', null, 'again', null]);
});

for (const name of [
  'aria-expanded',
  'draggable',
  'spellcheck',
  'contenteditable',
  'contentEditable',
]) {
  test(`bindAttr writes a boolean as a text in ${name}, and only null removes it`, () => {
    const element = page('<p></p>');
    const value = signal<string | boolean | null>(true);
    bindAttr(element, name, () => value.value);
    const results = [element.getAttribute(name)];
    for (const next of [false, null, 'mixed', 'false', true]) {
      value.value = next;
      flush();
      results.push(element.getAttribute(name));
    }
    assert.deepEqual(results, ['true', 'false', null, 'mixed', 'false', 'true']);
  });
}

test('bindClass adds and removes one class', () => {
  const element = page('<p class="card"></p>');
  const done = signal(true);
  bindClass(element, 'done', () => done.value);
  assert.equal(element.className, 'card done');
  done.value = false;
  flush();
  assert.equal(element.className, 'card');
});

// Not bindClass(): happy-dom writes the class also when it does not change. A browser does not.
test('bindText and bindAttr do not write to the page when the result is the same', () => {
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
  bindText(element, () => withToday('7 days'));
  bindAttr(element, 'title', () => withToday('7 days'));
  bindAttr(element, 'hidden', () => withToday(false));
  today.value = 2;
  flush();
  assert.equal(observer.takeRecords().length, 0);

  bindText(element, () => 'changed');
  assert.notEqual(observer.takeRecords().length, 0, 'the observer sees a real change');
});

test('a binding gives a function that stops it', () => {
  const element = page('<p></p>');
  const count = signal(1);
  const stop = bindText(element, () => count.value);
  stop();
  count.value = 2;
  flush();
  assert.equal(element.textContent, '1');
});

test('bindStyle keeps a style equal to the result, and does not write the same value again', () => {
  const element = page('<p style="--part: 0.5"></p>');
  const today = signal(1);
  const part = signal(0.5);
  const write = mock.method(element.style, 'setProperty');
  bindStyle(element, '--part', () => (today.value ? part.value : 0));
  today.value = 2;
  flush();
  assert.equal(write.mock.callCount(), 0);
  part.value = 0.75;
  flush();
  assert.equal(element.style.getPropertyValue('--part'), '0.75');
});

test('bindStyle keeps a style of an SVG element equal to the result', () => {
  const element: Element = page('<svg></svg>');
  const part = signal(0.5);
  assert.ok(element instanceof SVGElement);
  bindStyle(element, 'opacity', () => part.value);
  part.value = 0.75;
  flush();
  assert.equal(element.style.getPropertyValue('opacity'), '0.75');
});
