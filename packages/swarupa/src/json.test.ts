import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from './json.ts';
import { page } from './testing/dom.ts';

test('readJson reads the data with the name', () => {
  const root = page(`<section>
    <script type="application/json" data-json="other">{"total":1}</script>
    <script type="application/json" data-json="week">{"total":7}</script>
  </section>`);
  assert.deepEqual(readJson(root, 'week'), { total: 7 });
});

test('readJson throws an error that names the missing data', () => {
  assert.throws(() => readJson(page('<section></section>'), 'week'), {
    message: 'There is no <script type="application/json" data-json="week"> with text',
  });
});

test('readJson throws an error that names the data that is not JSON', () => {
  const root = page(
    '<section><script type="application/json" data-json="week">{"total"</script></section>',
  );
  assert.throws(() => readJson(root, 'week'), {
    message: 'The embedded JSON "week" is not correct',
  });
});
