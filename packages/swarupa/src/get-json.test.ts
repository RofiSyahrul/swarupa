import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getJson } from './get-json.ts';
import { page } from './testing/dom.ts';

test('getJson reads the data with the name', () => {
  const root = page(`<section>
    <script type="application/json" data-json="other">{"total":1}</script>
    <script type="application/json" data-json="week">{"total":7}</script>
  </section>`);
  assert.deepEqual(getJson(root, 'week'), { total: 7 });
});

test('getJson reads the data of a name with a quote or a backslash', () => {
  const root = page(`<section>
    <script type="application/json" data-json="a&quot;b">1</script>
    <script type="application/json" data-json="a\\b">2</script>
    <script type="application/json" data-json='"]'>3</script>
  </section>`);
  assert.equal(getJson(root, 'a"b'), 1);
  assert.equal(getJson(root, 'a\\b'), 2);
  assert.equal(getJson(root, '"]'), 3);
});

test('getJson reads the first data if two have the same name', () => {
  const root = page(`<section>
    <script type="application/json" data-json="week">1</script>
    <script type="application/json" data-json="week">2</script>
  </section>`);
  assert.equal(getJson(root, 'week'), 1);
});

test('getJson throws an error that names the root and the missing data', () => {
  const missing = 'has no <script type="application/json" data-json="week"> with text';
  const root = page('<week-chart class="wide"></week-chart>');
  assert.throws(() => getJson(root, 'week'), {
    message: `<week-chart class="wide"></week-chart> ${missing}`,
  });
  assert.throws(() => getJson(document, 'week'), { message: `#document ${missing}` });
  assert.throws(() => getJson(document, 'a"b'), {
    message: '#document has no <script type="application/json" data-json="a"b"> with text',
  });
});

test('getJson throws an error that names the root and the data that is not JSON', () => {
  const root = page(
    '<section><script type="application/json" data-json="week">{"total"</script></section>',
  );
  assert.throws(() => getJson(root, 'week'), {
    message: 'The embedded JSON "week" in <section></section> is not correct',
  });
});
