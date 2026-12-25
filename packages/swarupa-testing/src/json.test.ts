import './node.ts';
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { bindText, define, getJson } from 'swarupa';
import { cleanup, json, mount } from './index.ts';

afterEach(cleanup);

test('a component reads the data of json in its setup', () => {
  define('week-chart', ({ host, get }) => {
    const { total } = getJson<{ total: number }>(host, 'week');
    bindText(get('output'), () => total);
  });
  const chart = mount(
    `<week-chart>${json('month', { total: 30 })}${json('week', { total: 7 })}<output></output></week-chart>`,
  );
  assert.equal(chart.querySelector('output')?.textContent, '7');
});

test('json keeps data that looks like HTML', () => {
  const data = ['</script><b>', '<!-- <script>', '&lt; "quoted" \'text\'', ' ', null];
  const root = mount(`<section>${json('texts', data)}</section>`);
  assert.equal(root.childElementCount, 1);
  assert.deepEqual(getJson(root, 'texts'), data);
});

test('json keeps a name with an ampersand', () => {
  const root = mount(`<section>${json('a&amp;b', 1)}</section>`);
  assert.equal(getJson(root, 'a&amp;b'), 1);
});

test('json throws an error that names the data that JSON cannot have', () => {
  const circle: Record<string, unknown> = {};
  circle.self = circle;
  for (const data of [undefined, () => 1, circle, 1n]) {
    assert.throws(() => json('week', data), { message: 'JSON cannot have the data "week"' });
  }
});
