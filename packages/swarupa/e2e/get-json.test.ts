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

test('getJson reads the data of a name with special characters', async ({ page, open }) => {
  await open(`<section>
    <script type="application/json" data-json="a&quot;b">1</script>
    <script type="application/json" data-json="a\\b">2</script>
    <script type="application/json" data-json="a&#13;b">3</script>
    <script type="application/json" data-json="half">4</script>
  </section>`);
  const results = await page.evaluate(() => {
    // HTML in UTF-8 cannot have half of a surrogate pair, but a script can write it.
    document.querySelector('[data-json="half"]')?.setAttribute('data-json', 'a\ud800b');
    return ['a"b', 'a\\b', 'a\rb', 'a\ud800b'].map((name) => swarupa.getJson(document, name));
  });
  expect(results).toEqual([1, 2, 3, 4]);
});

test('getJson gives its own error for a missing name with a quote', async ({ page, open }) => {
  await open('<section></section>');
  const message = await page.evaluate(() => {
    try {
      return swarupa.getJson(document, 'a"b');
    } catch (error) {
      return (error as Error).message;
    }
  });
  expect(message).toBe(
    '#document has no <script type="application/json" data-json="a"b"> with text',
  );
});
