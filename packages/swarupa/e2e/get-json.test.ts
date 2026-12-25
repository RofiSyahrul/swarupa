import { expect, test } from './library.ts';

test('getJson names each kind of root in the error for missing data', async ({ page, open }) => {
  await open('<week-chart class="wide">Loading</week-chart>');
  const messages = await page.evaluate(() => {
    const chart = document.querySelector('week-chart') as HTMLElement;
    return [chart, document, chart.attachShadow({ mode: 'open' })].map((root) => {
      try {
        return swarupa.getJson(root, 'week');
      } catch (error) {
        return (error as Error).message;
      }
    });
  });
  const missing = 'has no <script type="application/json" data-json="week"> with text';
  expect(messages).toEqual([
    `<week-chart class="wide"></week-chart> ${missing}`,
    `#document ${missing}`,
    `#document-fragment ${missing}`,
  ]);
});

test('getJson reads the data of a name with a quote or a backslash', async ({ page, open }) => {
  await open(`<section>
    <script type="application/json" data-json="a&quot;b">1</script>
    <script type="application/json" data-json="a\\b">2</script>
    <script type="application/json" data-json="a&#13;b">3</script>
  </section>`);
  const results = await page.evaluate(() =>
    ['a"b', 'a\\b', 'a\rb', 'b"a'].map((name) => {
      try {
        return swarupa.getJson(document, name);
      } catch (error) {
        return (error as Error).message;
      }
    }),
  );
  expect(results).toEqual([
    1,
    2,
    3,
    '#document has no <script type="application/json" data-json="b"a"> with text',
  ]);
});
