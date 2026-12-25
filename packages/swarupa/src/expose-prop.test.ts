import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bindText } from './bindings.ts';
import { define } from './define.ts';
import { exposeProp } from './expose-prop.ts';
import { flush } from './flush.ts';
import { effect } from './signals.ts';
import { page } from './testing/dom.ts';

interface DayCount extends HTMLElement {
  value: number;
}
declare global {
  interface HTMLElementTagNameMap {
    'day-count': DayCount;
  }
}

define('day-count', ({ host }) => {
  const value = exposeProp(host, 'value', Number(host.dataset.value));
  bindText(host, () => value.value);
});

test('exposeProp makes a property that reads and writes a signal', () => {
  const element = page('<day-count data-value="70"></day-count>') as DayCount;
  flush();
  assert.equal(element.value, 70);
  element.value = 67;
  assert.equal(element.value, 67);
  flush();
  assert.equal(element.textContent, '67');
});

test('exposeProp keeps a value that other code set before the setup', () => {
  const element = page('<day-count data-value="70"></day-count>') as DayCount;
  element.value = 67;
  flush();
  assert.equal(element.textContent, '67');
  element.value = 66;
  flush();
  assert.equal(element.textContent, '66', 'the property also works after the setup');
});

test('exposeProp keeps the value when the component leaves the page and returns', () => {
  const element = page('<day-count data-value="70"></day-count>') as DayCount;
  flush();
  element.value = 67;
  element.remove();
  flush();
  element.value = 66;
  document.body.append(element);
  flush();
  assert.equal(element.textContent, '66');
});

test('an effect of other code follows the property after the component leaves and returns', () => {
  const element = page('<day-count data-value="70"></day-count>') as DayCount;
  flush();
  const seen: number[] = [];
  const stop = effect(() => {
    seen.push(element.value);
  });
  element.remove();
  flush();
  document.body.append(element);
  flush();

  element.value = 67;
  flush();
  assert.deepEqual(seen, [70, 67]);
  assert.equal(element.textContent, '67');
  stop();
});
